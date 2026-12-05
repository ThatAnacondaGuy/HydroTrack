import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AlertLogEntry, AppSettings, HistoryData } from './app-types';

const SETTINGS_KEY = 'hydrotrack.settings.v1';
const ALERTS_KEY = 'hydrotrack.alerts.v1';
const HISTORY_KEY = 'hydrotrack.history.v1';
const MAX_ALERTS = 60;

export const DEFAULT_SETTINGS: AppSettings = {
  setupDone: false,
  connection: { mode: 'demo', baseUrl: 'hydrotrack.local' },
  household: { homeName: 'My home', people: 4, sources: ['municipal'], ratePerKl: 50 },
  taps: [
    { num: 1, name: 'Bathroom basin' },
    { num: 2, name: 'Bathroom bucket tap' },
    { num: 3, name: 'Kitchen sink' },
    { num: 4, name: 'Wash area' },
    { num: 5, name: 'Garden' },
  ],
  alerts: { drips: true, supply: true, budget: true, quality: true },
  sharing: { leaderboard: true, nickname: 'Tulsi', dashboardSync: false },
};

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the app keeps working with what's in memory.
  }
}

export async function loadSettings(): Promise<AppSettings> {
  const s = await readJson<Partial<AppSettings>>(SETTINGS_KEY);
  if (!s) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    connection: { ...DEFAULT_SETTINGS.connection, ...s.connection },
    household: { ...DEFAULT_SETTINGS.household, ...s.household },
    alerts: { ...DEFAULT_SETTINGS.alerts, ...s.alerts },
    sharing: { ...DEFAULT_SETTINGS.sharing, ...s.sharing },
    taps: Array.isArray(s.taps) && s.taps.length ? s.taps : DEFAULT_SETTINGS.taps,
  };
}

export const saveSettings = (s: AppSettings) => writeJson(SETTINGS_KEY, s);

export async function loadAlertLog(): Promise<AlertLogEntry[]> {
  const log = await readJson<AlertLogEntry[]>(ALERTS_KEY);
  return Array.isArray(log) ? log : [];
}

export const saveAlertLog = (log: AlertLogEntry[]) => writeJson(ALERTS_KEY, log.slice(0, MAX_ALERTS));

export async function loadHistory(): Promise<HistoryData> {
  const h = await readJson<HistoryData>(HISTORY_KEY);
  return {
    dayTotals: h && typeof h.dayTotals === 'object' && h.dayTotals ? h.dayTotals : {},
    todayLog: h && Array.isArray(h.todayLog) ? h.todayLog : [],
  };
}

export const saveHistory = (h: HistoryData) => writeJson(HISTORY_KEY, h);

/** Clears everything the app saved, for "Set up again". */
export async function clearAll(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([SETTINGS_KEY, ALERTS_KEY, HISTORY_KEY]);
  } catch {
    // ignore
  }
}
