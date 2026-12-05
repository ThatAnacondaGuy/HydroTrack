// Rewards maths, kept pure so it's easy to check. Drops: +10 for each day under the budget, and
// +10 more for each such day from day 5 of an unbroken run.

import type { AlertLogEntry, HistoryData } from '@/lib/app-types';
import { addDays, dateKey, lastSevenDays, monthToDate } from '@/lib/derive';
import type { HubState } from '@/lib/hub/types';

/** Every finished day the app knows about, as [date key, litres], oldest first. */
function knownDays(history: HistoryData, hub: HubState, now: Date): [string, number][] {
  const days = new Map<string, number>();
  const today = dateKey(now);
  for (const [k, v] of Object.entries(history.dayTotals)) if (k !== today) days.set(k, v);
  hub.history.forEach((litres, i) => {
    const k = dateKey(addDays(now, -(i + 1)));
    if (!days.has(k) && litres > 0) days.set(k, litres);
  });
  return [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
}

export function liveDrops(history: HistoryData, hub: HubState, now = new Date()): number {
  let drops = 0;
  let run = 0;
  let prev: string | null = null;
  for (const [key, litres] of knownDays(history, hub, now)) {
    if (prev && dateKey(addDays(new Date(`${key}T00:00:00`), -1)) !== prev) run = 0;
    if (litres > 0 && litres < hub.budget) {
      run += 1;
      drops += 10 + (run >= 5 ? 10 : 0);
    } else {
      run = 0;
    }
    prev = key;
  }
  return drops;
}

export interface Challenge {
  under: number;
  target: number;
  done: number;
  complete: boolean;
  todayCanFinish: boolean;
}

/** "Use under 450 L on 5 of the last 7 days." Today counts once it's over. */
export function weeklyChallenge(hub: HubState, under = 450, target = 5): Challenge {
  const days = lastSevenDays(hub);
  const done = Math.min(target, days.filter((d) => !d.isToday && d.litres > 0 && d.litres < under).length);
  return { under, target, done, complete: done >= target, todayCanFinish: done === target - 1 && hub.today < under };
}

export interface Badge {
  id: string;
  name: string;
  icon: 'check' | 'calendar' | 'moon' | 'drop' | 'tap';
  earned: boolean;
  how: string;
}

export function badges(opts: {
  setupDone: boolean;
  streak: number;
  isDemo: boolean;
  alertLog: AlertLogEntry[];
  history: HistoryData;
  people: number;
  now?: Date;
}): Badge[] {
  const now = opts.now ?? new Date();
  const savedDays = Object.keys(opts.history.dayTotals).length;
  const recentLeak = opts.alertLog.some((e) => e.kind === 'leak' && now.getTime() - e.at < 30 * 86_400_000);
  const month = monthToDate(opts.history, now);
  const perPerson = month.days ? month.litres / month.days / Math.max(1, opts.people) : Infinity;
  return [
    { id: 'setup', name: 'Set up', icon: 'check', earned: opts.setupDone, how: 'Finish setting up HydroTrack' },
    { id: 'week', name: '7-day run', icon: 'calendar', earned: opts.isDemo || opts.streak >= 7, how: 'Stay under budget 7 days in a row' },
    { id: 'nights', name: 'Quiet nights', icon: 'moon', earned: opts.isDemo || (savedDays >= 7 && !recentLeak), how: 'A week with no night leak warnings' },
    { id: 'under100', name: 'Under 100 L', icon: 'drop', earned: !opts.isDemo && month.days >= 7 && perPerson < 100, how: 'Under 100 L a person a day for a month' },
    { id: 'leak', name: 'Leak fixer', icon: 'tap', earned: false, how: 'Fix a dripping tap within a day (needs tap transmitters)' },
  ];
}
