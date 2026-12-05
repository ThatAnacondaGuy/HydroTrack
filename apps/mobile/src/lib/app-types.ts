export type AlertKind = 'urgent' | 'leak' | 'drip' | 'budget' | 'quality' | 'supply' | 'info';

/** One alert the app has seen, newest first in the log. */
export interface AlertLogEntry {
  id: string;
  kind: AlertKind;
  title: string;
  body: string;
  /** When it started, ms since epoch. */
  at: number;
  /** When it ended, or null while it's still active. */
  resolvedAt: number | null;
  /** The tap number, when the alert is about one tap. */
  tap?: number;
}

export type WaterSource = 'municipal' | 'borewell' | 'tanker' | 'society';

export interface Household {
  homeName: string;
  people: number;
  sources: WaterSource[];
  /** Water rate in rupees per 1,000 L, or null if the home doesn't pay per litre. */
  ratePerKl: number | null;
}

export interface TapInfo {
  num: number;
  name: string;
}

export interface AlertPrefs {
  drips: boolean;
  supply: boolean;
  budget: boolean;
  quality: boolean;
}

export interface SharingPrefs {
  leaderboard: boolean;
  nickname: string;
  dashboardSync: boolean;
}

export interface Connection {
  mode: 'demo' | 'hub';
  /** e.g. "hydrotrack.local" or "192.168.1.40". */
  baseUrl: string;
}

export interface AppSettings {
  setupDone: boolean;
  connection: Connection;
  household: Household;
  taps: TapInfo[];
  alerts: AlertPrefs;
  sharing: SharingPrefs;
}

/** Litres per day by date ("2026-12-05"), plus today's samples, for the Insights charts. */
export interface HistoryData {
  dayTotals: Record<string, number>;
  todayLog: { t: number; litres: number }[];
}
