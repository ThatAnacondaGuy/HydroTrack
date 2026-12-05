import type { HubState, LightColour, ValveState } from './types';

const VALVES: readonly ValveState[] = ['open', 'closing', 'closed', 'opening', 'fault'];
const COLOURS: readonly LightColour[] = ['green', 'amber', 'red', 'off'];

const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Turns the valve box's JSON into a HubState, filling safe defaults for anything missing. */
export function parseHubState(raw: unknown): HubState {
  if (!isRecord(raw)) throw new Error('The valve box sent something unexpected.');
  const alert = isRecord(raw.alert) ? raw.alert : null;
  const lights = isRecord(raw.lights) ? raw.lights : {};
  const sent = String(lights.sent ?? 'none');
  return {
    valve: VALVES.includes(raw.valve as ValveState) ? (raw.valve as ValveState) : 'fault',
    reason: typeof raw.reason === 'string' ? raw.reason : '',
    away: raw.away === true,
    autoClose: raw.autoClose !== false,
    budget: num(raw.budget, 540),
    runLimit: num(raw.runLimit, 20),
    today: num(raw.today),
    flow: num(raw.flow),
    running: raw.running === true,
    tds: num(raw.tds),
    temp: typeof raw.temp === 'number' && Number.isFinite(raw.temp) ? raw.temp : null,
    colour: COLOURS.includes(raw.colour as LightColour) ? (raw.colour as LightColour) : 'off',
    alert: alert
      ? { title: String(alert.title ?? ''), body: String(alert.body ?? ''), left: num(alert.left, -1) }
      : null,
    night: typeof raw.night === 'string' && raw.night.length > 0 ? raw.night : null,
    history: Array.isArray(raw.history) ? raw.history.slice(0, 7).map((x) => num(x)) : [],
    lights: {
      address: String(lights.address ?? ''),
      sent: (COLOURS as readonly string[]).includes(sent) ? (sent as LightColour) : 'none',
      duty: num(lights.duty),
      pairing: num(lights.pairing),
    },
  };
}
