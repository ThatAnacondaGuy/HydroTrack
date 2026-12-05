// The valve box (hub v2) phone API, exactly as hardware/firmware/hub_v2/hub_v2.ino serves it.
//   GET  /api/state
//   POST /api/valve?action=open|close
//   POST /api/dismiss
//   POST /api/settings?away=1|0&auto=1|0&budget=<litres>&runLimit=<minutes>
//   POST /api/lights?action=pair   or   ?action=test&colour=green|amber|red|off
// Every call answers with the full state below.

export type ValveState = 'open' | 'closing' | 'closed' | 'opening' | 'fault';
export type LightColour = 'green' | 'amber' | 'red' | 'off';

export interface HubAlert {
  title: string;
  body: string;
  /** Seconds until the valve closes by itself, or -1 when auto-close is off. */
  left: number;
}

export interface HubLights {
  /** The 20-bit code every tap light learns, as 5 hex digits (e.g. "3A5C1"). */
  address: string;
  /** The colour last sent to the tap lights, or "none". */
  sent: LightColour | 'none';
  /** Radio use in the last hour, in percent (India's 433 MHz rules allow 10). */
  duty: number;
  /** Seconds left in the pairing window, 0 when not pairing. */
  pairing: number;
}

export interface HubState {
  valve: ValveState;
  /** Why the valve last moved, e.g. "Closed from the phone". May be empty. */
  reason: string;
  away: boolean;
  autoClose: boolean;
  /** Daily budget, litres. */
  budget: number;
  /** Minutes of non-stop flow before the "left running" countdown. */
  runLimit: number;
  /** Litres used today. */
  today: number;
  /** Flow now, litres per minute. */
  flow: number;
  /** True while water is flowing. */
  running: boolean;
  /** Dissolved solids, ppm. */
  tds: number;
  /** Water temperature in °C, or null if the thermistor is missing. */
  temp: number | null;
  /** Today's budget colour, the one the tap lights show while water runs. */
  colour: LightColour;
  alert: HubAlert | null;
  /** The night leak warning, or null. */
  night: string | null;
  /** Litres per day for the last 7 days. history[0] is yesterday, history[6] is 7 days ago. */
  history: number[];
  lights: HubLights;
}

export interface HubSettingsPatch {
  away?: boolean;
  autoClose?: boolean;
  budget?: number;
  runLimit?: number;
}

export interface HubClient {
  getState(): Promise<HubState>;
  setValve(action: 'open' | 'close'): Promise<HubState>;
  dismiss(): Promise<HubState>;
  setSettings(patch: HubSettingsPatch): Promise<HubState>;
  pairLights(): Promise<HubState>;
  testLights(colour: LightColour): Promise<HubState>;
}
