// Small, pure helpers that turn the valve box's numbers into what the screens show.

import type { StateColour } from '@/theme';

import type { HistoryData } from './app-types';
import type { HubState } from './hub/types';

/** 1234.5 -> "1,235" (Indian grouping). */
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-IN');

/** Same thresholds as the firmware: amber from 75 % of the budget, red from 100 %. */
export function budgetState(today: number, budget: number): StateColour {
  const share = today / Math.max(1, budget);
  return share >= 1 ? 'red' : share >= 0.75 ? 'amber' : 'green';
}

export const BUDGET_CHIP: Record<StateColour, string> = {
  green: 'On track · tap lights green',
  amber: 'Close to budget · tap lights amber',
  red: 'Over budget · tap lights red',
};

export interface WaterLeft {
  used: number;
  budget: number;
  /** Litres left; negative when over budget. */
  left: number;
  over: boolean;
  /** Tank level 0..1. */
  level: number;
  /** Whole percent left, 0..100. */
  pctLeft: number;
  state: StateColour;
}

export function waterLeft(today: number, budget: number): WaterLeft {
  const b = Math.max(1, budget);
  const left = b - today;
  const level = Math.max(0, Math.min(1, left / b));
  return { used: today, budget: b, left, over: left < 0, level, pctLeft: Math.round(level * 100), state: budgetState(today, b) };
}

export const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Local date as "YYYY-MM-DD". */
export function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export interface DayValue {
  key: string;
  label: string;
  litres: number;
  isToday: boolean;
}

/** The last 7 days, oldest first, ending with today so far. Uses the valve box's history. */
export function lastSevenDays(hub: Pick<HubState, 'history' | 'today'>, now = new Date()): DayValue[] {
  const days: DayValue[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = addDays(now, -(i + 1));
    days.push({ key: dateKey(d), label: WEEKDAY[d.getDay()], litres: hub.history[i] ?? 0, isToday: false });
  }
  days.push({ key: dateKey(now), label: 'Today', litres: hub.today, isToday: true });
  return days;
}

/** Days in a row under budget, counting back from yesterday. A day with no data ends the streak. */
export function streakUnderBudget(history: number[], budget: number): number {
  let n = 0;
  for (const litres of history) {
    if (litres > 0 && litres < budget) n++;
    else break;
  }
  return n;
}

/** Drops today would earn: 10 for a day under budget, 10 more from day 5 of a streak. */
export const dropsToday = (streak: number): number => 10 + (streak + 1 >= 5 ? 10 : 0);

export interface Level {
  name: string;
  meaning: string;
  from: number;
}

export const LEVELS: readonly Level[] = [
  { name: 'Boond', meaning: 'the drop', from: 0 },
  { name: 'Dhaara', meaning: 'the stream', from: 1000 },
  { name: 'Nadi', meaning: 'the river', from: 2000 },
  { name: 'Sagar', meaning: 'the ocean', from: 4000 },
];

export interface LevelInfo {
  index: number;
  level: Level;
  next: Level | null;
  toNext: number;
  /** Position on a track with the 4 levels evenly spaced, 0..1. */
  track: number;
}

export function levelFor(drops: number): LevelInfo {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (drops >= l.from) index = i;
  });
  const level = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const frac = next ? (drops - level.from) / (next.from - level.from) : 0;
  return {
    index,
    level,
    next,
    toNext: next ? Math.max(0, next.from - drops) : 0,
    track: Math.min(1, (index + frac) / (LEVELS.length - 1)),
  };
}

/** Rupees for a number of litres at a rate per 1,000 L. */
export const billRupees = (litres: number, ratePerKl: number): number => (litres * ratePerKl) / 1000;

/** BIS IS 10500: acceptable up to 500 mg/L, permissible up to 2000 mg/L when there's no other source. */
export function tdsVerdict(tds: number): { label: string; state: StateColour } {
  if (tds <= 500) return { label: 'Good', state: 'green' };
  if (tds <= 2000) return { label: 'High', state: 'amber' };
  return { label: 'Very high', state: 'red' };
}

/** "6:12 am" */
export function formatTime(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
}

/** "Today 6:12 am", "Yesterday 5:47 pm", "Thu 5:47 pm" (this week) or "12 Nov". */
export function formatDayTime(ts: number, now = Date.now()): string {
  const d = new Date(ts);
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const days = Math.floor((startToday.getTime() - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days <= 0) return `Today ${formatTime(ts)}`;
  if (days === 1) return `Yesterday ${formatTime(ts)}`;
  if (days < 7) return `${WEEKDAY[d.getDay()]} ${formatTime(ts)}`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Litres per day for the days of this month so far, from the saved history. */
export function monthToDate(h: HistoryData, now = new Date()): { litres: number; days: number } {
  let litres = 0;
  let days = 0;
  for (let d = 1; d <= now.getDate(); d++) {
    const v = h.dayTotals[dateKey(new Date(now.getFullYear(), now.getMonth(), d))];
    if (v !== undefined) {
      litres += v;
      days++;
    }
  }
  return { litres, days };
}

/** Today's use in 2-hour blocks (12 values), from the samples the app saved while running. */
export function todayBlocks(h: HistoryData, now = new Date()): number[] {
  const blocks = new Array<number>(12).fill(0);
  const key = dateKey(now);
  const pts = h.todayLog.filter((p) => dateKey(new Date(p.t)) === key).sort((a, b) => a.t - b.t);
  let prev = 0;
  for (const p of pts) {
    const block = Math.min(11, Math.floor(new Date(p.t).getHours() / 2));
    blocks[block] += Math.max(0, p.litres - prev);
    prev = p.litres;
  }
  return blocks;
}

/** Adds today's total and any missing past days to the saved history. Returns the same object if nothing changed. */
export function recordHistory(h: HistoryData, hub: HubState, now: number): HistoryData {
  const today = new Date(now);
  const key = dateKey(today);
  let changed = false;
  const dayTotals = { ...h.dayTotals };
  const rounded = Math.round(hub.today * 10) / 10;
  if (dayTotals[key] !== rounded) {
    dayTotals[key] = rounded;
    changed = true;
  }
  hub.history.forEach((litres, i) => {
    const k = dateKey(addDays(today, -(i + 1)));
    if (dayTotals[k] === undefined && litres > 0) {
      dayTotals[k] = litres;
      changed = true;
    }
  });
  let todayLog = h.todayLog.filter((p) => dateKey(new Date(p.t)) === key);
  if (todayLog.length !== h.todayLog.length) changed = true;
  const last = todayLog[todayLog.length - 1];
  if (!last || now - last.t >= 5 * 60_000 || hub.today - last.litres >= 5) {
    todayLog = [...todayLog, { t: now, litres: hub.today }];
    changed = true;
  }
  return changed ? { dayTotals, todayLog } : h;
}
