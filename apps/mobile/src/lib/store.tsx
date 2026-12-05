// The app's one shared store: settings, the latest valve box state, the alert log and saved
// history. Screens read it with useApp().

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { AlertKind, AlertLogEntry, AppSettings, Connection, HistoryData } from './app-types';
import { makeDemoAlertLog } from './demo-data';
import { budgetState, recordHistory } from './derive';
import { getDemoHub, type DemoScenario } from './hub/demo';
import { createHttpHub } from './hub/http';
import type { HubClient, HubSettingsPatch, HubState, LightColour } from './hub/types';
import { notify, type NotifyLevel } from './notify';
import {
  DEFAULT_SETTINGS,
  clearAll,
  loadAlertLog,
  loadHistory,
  loadSettings,
  saveAlertLog,
  saveHistory,
  saveSettings,
} from './storage';

export type HubStatus = 'connecting' | 'online' | 'offline';

export interface AppContextValue {
  /** Saved settings have loaded. */
  ready: boolean;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)) => void;
  /** True when the app runs on the pretend valve box with sample data. */
  isDemo: boolean;
  /** The latest valve box state, or null before the first answer. */
  hub: HubState | null;
  status: HubStatus;
  /** The last problem talking to the valve box, in plain words. */
  error: string | null;
  lastUpdated: number | null;
  /** Newest first. Unresolved entries are the "New" alerts. */
  alertLog: AlertLogEntry[];
  resolveAlert: (id: string) => void;
  /** Saved day totals and today's samples (live mode only; empty in demo mode). */
  history: HistoryData;
  refresh: () => Promise<void>;
  setValve: (action: 'open' | 'close') => Promise<boolean>;
  /** "It's me": cancels the left-running countdown. */
  dismissAlert: () => Promise<boolean>;
  setHubSettings: (patch: HubSettingsPatch) => Promise<boolean>;
  /** Opens the 20 s pairing window on the valve box. */
  pairLights: () => Promise<boolean>;
  testLights: (colour: LightColour) => Promise<boolean>;
  /** Tries a valve box address without saving it. Throws a readable error if it fails. */
  testConnection: (baseUrl: string) => Promise<HubState>;
  setConnection: (c: Connection) => void;
  /** Demo mode only: act out a situation. */
  runDemo: (scenario: DemoScenario) => Promise<void>;
  /** Forget everything and start setup again. */
  resetApp: () => Promise<void>;
}

const POLL_MS = 2000;
const FAST_POLL_MS = 1000;
const EMPTY_HISTORY: HistoryData = { dayTotals: {}, todayLog: [] };

interface HubEvent {
  kind: AlertKind;
  title: string;
  body: string;
}

const levelFor = (k: AlertKind): NotifyLevel => (k === 'urgent' ? 'urgent' : k === 'supply' ? 'quiet' : 'important');

function wanted(s: AppSettings, kind: AlertKind): boolean {
  switch (kind) {
    case 'urgent':
      return true;
    case 'leak':
    case 'drip':
      return s.alerts.drips;
    case 'budget':
      return s.alerts.budget;
    case 'quality':
      return s.alerts.quality;
    case 'supply':
      return s.alerts.supply;
    default:
      return true;
  }
}

/** What changed between two valve box readings that a person should hear about. */
function detectEvents(prev: HubState | null, hub: HubState): HubEvent[] {
  const events: HubEvent[] = [];
  if (hub.alert && (!prev || !prev.alert || prev.alert.title !== hub.alert.title)) {
    events.push({ kind: 'urgent', title: hub.alert.title, body: hub.alert.body });
  }
  if (hub.night && (!prev || prev.night !== hub.night)) {
    events.push({ kind: 'leak', title: 'Possible leak at night', body: hub.night });
  }
  if (prev) {
    const was = budgetState(prev.today, prev.budget);
    const is = budgetState(hub.today, hub.budget);
    if (was === 'green' && is === 'amber') {
      events.push({ kind: 'budget', title: '75% of today’s budget used', body: 'The tap lights are amber now.' });
    }
    if (was !== 'red' && is === 'red') {
      events.push({ kind: 'budget', title: 'Over today’s budget', body: 'The tap lights are red now.' });
    }
    if (prev.tds <= 500 && hub.tds > 500) {
      events.push({
        kind: 'quality',
        title: 'TDS above 500 ppm (BIS IS 10500)',
        body: `${Math.round(hub.tds)} ppm is over the acceptable limit for drinking water.`,
      });
    }
  }
  return events;
}

function applyEvents(log: AlertLogEntry[], events: HubEvent[], prev: HubState | null, hub: HubState, now: number): AlertLogEntry[] {
  let next = log;
  if (prev?.alert && !hub.alert) {
    next = next.map((e) => (e.kind === 'urgent' && e.resolvedAt === null ? { ...e, resolvedAt: now } : e));
  }
  if (prev?.night && !hub.night) {
    next = next.map((e) => (e.kind === 'leak' && e.resolvedAt === null ? { ...e, resolvedAt: now } : e));
  }
  for (const ev of events) {
    if (next.some((e) => e.resolvedAt === null && e.title === ev.title)) continue;
    const isNotice = ev.kind === 'budget' || ev.kind === 'quality';
    next = [
      { id: `${now}-${Math.floor(Math.random() * 1e6)}`, kind: ev.kind, title: ev.title, body: ev.body, at: now, resolvedAt: isNotice ? now : null },
      ...next,
    ];
  }
  return next;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hub, setHub] = useState<HubState | null>(null);
  const [status, setStatus] = useState<HubStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [liveLog, setLiveLog] = useState<AlertLogEntry[]>([]);
  const [demoLog, setDemoLog] = useState<AlertLogEntry[]>(() => makeDemoAlertLog());
  const [history, setHistory] = useState<HistoryData>(EMPTY_HISTORY);

  const isDemo = settings.connection.mode === 'demo';

  // Load what was saved, once.
  useEffect(() => {
    let alive = true;
    void Promise.all([loadSettings(), loadAlertLog(), loadHistory()]).then(([s, log, h]) => {
      if (!alive) return;
      setSettings(s);
      setLiveLog(log);
      setHistory(h);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (ready) void saveSettings(settings);
  }, [ready, settings]);

  useEffect(() => {
    if (ready) void saveAlertLog(liveLog);
  }, [ready, liveLog]);

  // History changes on every reading while water runs, so it's saved at most every 15 s.
  const historyRef = useRef(history);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    historyRef.current = history;
    if (!ready || saveTimer.current) return;
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void saveHistory(historyRef.current);
    }, 15_000);
  }, [ready, history]);
  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const client = useMemo<HubClient>(
    () => (isDemo ? getDemoHub() : createHttpHub(settings.connection.baseUrl)),
    [isDemo, settings.connection.baseUrl],
  );

  const prevHub = useRef<HubState | null>(null);

  // A different valve box (or demo) starts from a clean slate.
  useEffect(() => {
    prevHub.current = null;
    setHub(null);
    setStatus('connecting');
    setError(null);
  }, [client]);

  const apply = useCallback((next: HubState) => {
    setHub(next);
    setStatus('online');
    setError(null);
    setLastUpdated(Date.now());
  }, []);

  // Ask the valve box for its state: every second while something counts down, else every 2 s.
  const fast = hub !== null && (hub.alert !== null || hub.lights.pairing > 0 || hub.valve === 'closing' || hub.valve === 'opening');
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const tick = async () => {
      try {
        const s = await client.getState();
        if (alive) apply(s);
      } catch (e) {
        if (alive) {
          setStatus('offline');
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    };
    void tick();
    const id = setInterval(() => void tick(), fast ? FAST_POLL_MS : POLL_MS);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') void tick();
    });
    return () => {
      alive = false;
      clearInterval(id);
      sub.remove();
    };
  }, [ready, client, apply, fast]);

  // Turn changes into alerts, notifications and saved history.
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    if (!hub) return;
    const prev = prevHub.current;
    prevHub.current = hub;
    if (prev === hub) return;
    const now = Date.now();
    if (!isDemo) setHistory((h) => recordHistory(h, hub, now));
    const events = detectEvents(prev, hub);
    const setLog = isDemo ? setDemoLog : setLiveLog;
    setLog((log) => applyEvents(log, events, prev, hub, now));
    // Only notify about things that started while the app was watching.
    if (prev) {
      for (const ev of events) {
        if (wanted(settingsRef.current, ev.kind)) void notify(ev.title, ev.body, levelFor(ev.kind));
      }
    }
  }, [hub, isDemo]);

  const act = useCallback(
    async (fn: (c: HubClient) => Promise<HubState>): Promise<boolean> => {
      try {
        apply(await fn(client));
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        return false;
      }
    },
    [client, apply],
  );

  const updateSettings = useCallback((patch: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)) => {
    setSettings((prev) => (typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }));
  }, []);

  const resolveAlert = useCallback(
    (id: string) => {
      const setLog = isDemo ? setDemoLog : setLiveLog;
      setLog((log) => log.map((e) => (e.id === id && e.resolvedAt === null ? { ...e, resolvedAt: Date.now() } : e)));
    },
    [isDemo],
  );

  const refresh = useCallback(async () => {
    await act((c) => c.getState());
  }, [act]);

  const runDemo = useCallback(
    async (scenario: DemoScenario) => {
      if (!isDemo) return;
      apply(await getDemoHub().run(scenario));
      if (scenario === 'reset') setDemoLog(makeDemoAlertLog());
    },
    [isDemo, apply],
  );

  const resetApp = useCallback(async () => {
    await clearAll();
    await getDemoHub().run('reset');
    setLiveLog([]);
    setDemoLog(makeDemoAlertLog());
    setHistory(EMPTY_HISTORY);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      settings,
      updateSettings,
      isDemo,
      hub,
      status,
      error,
      lastUpdated,
      alertLog: isDemo ? demoLog : liveLog,
      resolveAlert,
      history: isDemo ? EMPTY_HISTORY : history,
      refresh,
      setValve: (action) => act((c) => c.setValve(action)),
      dismissAlert: () => act((c) => c.dismiss()),
      setHubSettings: (patch) => act((c) => c.setSettings(patch)),
      pairLights: () => act((c) => c.pairLights()),
      testLights: (colour) => act((c) => c.testLights(colour)),
      testConnection: (baseUrl) => createHttpHub(baseUrl).getState(),
      setConnection: (connection) => updateSettings({ connection }),
      runDemo,
      resetApp,
    }),
    [ready, settings, updateSettings, isDemo, hub, status, error, lastUpdated, demoLog, liveLog, resolveAlert, history, refresh, act, runDemo, resetApp],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const v = useContext(AppContext);
  if (!v) throw new Error('useApp() must be used inside <AppProvider>.');
  return v;
}
