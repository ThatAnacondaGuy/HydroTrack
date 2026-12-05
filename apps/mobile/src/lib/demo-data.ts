// Sample data for demo mode. It matches the app design (apps/mobile-app-design): a 4-person home
// with a 540 L daily budget. Anything here that the valve box can't measure yet (per tap, water
// supply, leaderboard) is shown only in demo mode, and the live screens say what's needed.

import type { AlertLogEntry } from './app-types';

export interface DemoTapToday {
  num: number;
  litres: number;
  status: 'off' | 'running' | 'dripping';
  flow?: number;
  since?: string;
  batteryLow?: boolean;
}

export const DEMO_TAPS_TODAY: DemoTapToday[] = [
  { num: 1, litres: 41, status: 'off' },
  { num: 2, litres: 96, status: 'dripping', since: '9:52 am' },
  { num: 3, litres: 128, status: 'running', flow: 6.2 },
  { num: 4, litres: 30, status: 'off' },
  { num: 5, litres: 0, status: 'off', batteryLow: true },
];
/** Toilets and washing machine: no tap light, counted at the main pipe. */
export const DEMO_MAIN_PIPE_TODAY = 17;

export const DEMO_TAPS_WEEK: { num: number | null; name?: string; litres: number }[] = [
  { num: 3, litres: 909 },
  { num: 2, litres: 682 },
  { num: null, name: 'Toilets and washer (main pipe)', litres: 425 },
  { num: 1, litres: 398 },
  { num: 4, litres: 284 },
  { num: 5, litres: 142 },
];

/** Today in 2-hour blocks from midnight; adds up to 312 L. */
export const DEMO_DAY_BLOCKS = [0, 0, 6, 118, 96, 92, 0, 0, 0, 0, 0, 0];

/** This month by week. */
export const DEMO_MONTH_WEEKS = [2910, 2760, 2980, 2840];

export const DEMO_WEEK_CHANGE_PCT = -6;
export const DEMO_SAVED_MONTH = { litres: 1240 };

export const DEMO_REWARDS = {
  drops: 1480,
  challenge: { underLitres: 450, days: 5, done: 4, reward: 50 },
  badges: [
    { id: 'setup', name: 'Set up', earned: true },
    { id: 'week', name: '7-day run', earned: true },
    { id: 'nights', name: 'Quiet nights', earned: true },
    { id: 'under100', name: 'Under 100 L', earned: false },
    { id: 'leak', name: 'Leak fixer', earned: false },
  ],
};

export const DEMO_LEADERBOARD = {
  society: 'Green Valley Society',
  homes: 24,
  rank: 3,
  rows: [
    { rank: 1, name: 'Neem', perPerson: 91 },
    { rank: 2, name: 'Gulmohar', perPerson: 97 },
    { rank: 3, name: 'Tulsi', perPerson: 103, you: true },
    { rank: 4, name: 'Banyan', perPerson: 109 },
    { rank: 5, name: 'Lotus', perPerson: 114 },
    { rank: 6, name: 'Peepal', perPerson: 120 },
    { rank: 7, name: 'Mango', perPerson: 126 },
  ],
};

/** The demo's alert history, placed relative to now. */
export function makeDemoAlertLog(now = Date.now()): AlertLogEntry[] {
  const at = (daysAgo: number, h: number, m: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  return [
    {
      id: 'demo-drip',
      kind: 'drip',
      tap: 2,
      title: 'Tap 2 · Bathroom is dripping',
      body: 'Its light is blinking amber. Turn it fully off. This alert clears itself once the tap is dry.',
      at: now - 38 * 60_000,
      resolvedAt: null,
    },
    {
      id: 'demo-supply',
      kind: 'supply',
      title: 'Water supply started',
      body: 'Pressure is back on the main pipe. A good time to fill the tank and buckets.',
      at: now - 4 * 3_600_000,
      resolvedAt: null,
    },
    { id: 'demo-garden', kind: 'urgent', tap: 5, title: 'Tap 5 · Garden left running', body: 'The valve shut after 22 min.', at: at(2, 17, 47), resolvedAt: at(2, 17, 49) },
    { id: 'demo-75', kind: 'budget', title: '75% of the day’s budget used', body: 'The tap lights turned amber.', at: at(2, 18, 40), resolvedAt: at(2, 23, 59) },
    { id: 'demo-night', kind: 'leak', title: 'Possible leak at night', body: 'Water never stopped between 1 and 5 am.', at: at(3, 5, 0), resolvedAt: at(3, 9, 0) },
    { id: 'demo-tds', kind: 'quality', title: 'TDS above 500 ppm (BIS IS 10500)', body: '520 ppm, normal again by 8:30 am.', at: at(4, 7, 10), resolvedAt: at(4, 8, 30) },
    { id: 'demo-away', kind: 'urgent', title: 'Water ran while you were away', body: 'The valve shut after 5 s.', at: at(6, 15, 15), resolvedAt: at(6, 15, 16) },
  ];
}
