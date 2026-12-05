// A pretend valve box for demo mode. It behaves like hub_v2: water adds up while it runs, the valve
// takes a few seconds to move, a tap left running gets a 2-minute countdown, and away mode shuts
// the valve after 5 s of flow. It only advances when asked for its state, which the app does
// every 2 s.

import type { HubClient, HubSettingsPatch, HubState, LightColour } from './types';

export type DemoScenario = 'tapLeftRunning' | 'waterWhileAway' | 'nightLeak' | 'startWater' | 'stopWater' | 'reset';

export interface DemoHub extends HubClient {
  run(scenario: DemoScenario): Promise<HubState>;
}

const NIGHT_TEXT = 'Water never stopped between 1 and 5 am. A toilet or a tap may be leaking.';
const VALVE_MOVE_MS = 2500;
const AUTO_CLOSE_S = 120;
const AWAY_CONFIRM_S = 5;
const RUN_ALERT_LPM = 1.5;
const DEMO_FLOW = 6.2;

const colourFor = (today: number, budget: number): LightColour => {
  const share = today / Math.max(1, budget);
  return share >= 1 ? 'red' : share >= 0.75 ? 'amber' : 'green';
};

function initialState(): HubState {
  return {
    valve: 'open',
    reason: '',
    away: false,
    autoClose: true,
    budget: 540,
    runLimit: 20,
    today: 312,
    flow: DEMO_FLOW,
    running: true,
    tds: 190,
    temp: 25,
    colour: 'green',
    alert: null,
    night: null,
    history: [318, 515, 470, 420, 395, 410, 455],
    lights: { address: '3A5C1', sent: 'green', duty: 2.4, pairing: 0 },
  };
}

export function createDemoHub(): DemoHub {
  let s = initialState();
  let demand = DEMO_FLOW; // litres a minute that open taps would draw
  let last = Date.now();
  let runSeconds = 4 * 60; // the kitchen tap has run for 4 minutes
  let awaySeconds = 0;
  let moveUntil = 0;
  let pairUntil = 0;
  let deadline = 0; // when the left-running countdown closes the valve
  let testUntil = 0;

  const close = (reason: string, now: number) => {
    if (s.valve === 'open' || s.valve === 'opening') {
      s.valve = 'closing';
      moveUntil = now + VALVE_MOVE_MS;
    }
    s.reason = reason;
  };

  function step(): void {
    const now = Date.now();
    const dt = Math.min(10, Math.max(0, (now - last) / 1000));
    last = now;

    if ((s.valve === 'closing' || s.valve === 'opening') && now >= moveUntil) {
      s.valve = s.valve === 'closing' ? 'closed' : 'open';
    }

    const flowing = demand > 0 && (s.valve === 'open' || s.valve === 'closing');
    s.running = flowing;
    s.flow = flowing ? demand : 0;
    s.today += (s.flow * dt) / 60;

    // A tap left running: warn at the run limit, then close after the countdown.
    if (flowing && s.flow >= RUN_ALERT_LPM) runSeconds += dt;
    else runSeconds = 0;
    if (!s.alert && runSeconds >= s.runLimit * 60) {
      s.alert = {
        title: `Water running for ${s.runLimit} min`,
        body: 'A tap may be left open. The valve closes unless someone is using water.',
        left: s.autoClose ? AUTO_CLOSE_S : -1,
      };
      deadline = now + AUTO_CLOSE_S * 1000;
    }
    if (s.alert && s.alert.left >= 0 && s.alert.title.startsWith('Water running')) {
      const left = Math.max(0, Math.ceil((deadline - now) / 1000));
      s.alert = { ...s.alert, left };
      if (left === 0) {
        close('Closed: water ran too long', now);
        s.alert = { title: 'Valve closed', body: 'Water ran too long, so the valve closed. Open it when you need water.', left: -1 };
        runSeconds = 0;
      }
    }

    // Away mode: any flow for 5 s closes the valve at once.
    if (s.away && flowing) awaySeconds += dt;
    else awaySeconds = 0;
    if (s.away && awaySeconds >= AWAY_CONFIRM_S) {
      close('Closed: water ran while away', now);
      s.alert = { title: 'Water while away', body: 'Water ran while away mode was on, so the valve closed.', left: -1 };
      awaySeconds = 0;
    }

    s.colour = colourFor(s.today, s.budget);
    s.lights = {
      ...s.lights,
      pairing: Math.max(0, Math.ceil((pairUntil - now) / 1000)),
      sent: now < testUntil ? s.lights.sent : flowing ? s.colour : 'off',
    };
  }

  const snapshot = (): HubState => JSON.parse(JSON.stringify(s)) as HubState;
  const respond = async (): Promise<HubState> => {
    step();
    return snapshot();
  };

  return {
    getState: respond,
    async setValve(action) {
      step();
      const now = Date.now();
      if (action === 'close') close('Closed from the phone', now);
      else if (s.valve === 'closed' || s.valve === 'closing' || s.valve === 'fault') {
        s.valve = 'opening';
        moveUntil = now + VALVE_MOVE_MS;
        s.reason = 'Opened from the phone';
        if (s.alert && s.alert.left < 0) s.alert = null;
      }
      return snapshot();
    },
    async dismiss() {
      step();
      s.alert = null;
      runSeconds = 0;
      awaySeconds = 0;
      return snapshot();
    },
    async setSettings(p: HubSettingsPatch) {
      step();
      if (p.away !== undefined) s.away = p.away;
      if (p.autoClose !== undefined) {
        s.autoClose = p.autoClose;
        if (s.alert && s.alert.title.startsWith('Water running')) s.alert = { ...s.alert, left: p.autoClose ? s.alert.left : -1 };
      }
      if (p.budget !== undefined && p.budget > 0) s.budget = Math.round(p.budget);
      if (p.runLimit !== undefined && p.runLimit > 0) s.runLimit = Math.round(p.runLimit);
      return respond();
    },
    async pairLights() {
      step();
      pairUntil = Date.now() + 20_000;
      return respond();
    },
    async testLights(colour: LightColour) {
      step();
      testUntil = Date.now() + 5000;
      s.lights = { ...s.lights, sent: colour };
      return snapshot();
    },
    async run(scenario: DemoScenario) {
      step();
      const now = Date.now();
      switch (scenario) {
        case 'tapLeftRunning':
          demand = DEMO_FLOW;
          runSeconds = s.runLimit * 60 - 3;
          break;
        case 'waterWhileAway':
          s.away = true;
          demand = DEMO_FLOW;
          break;
        case 'nightLeak':
          s.night = NIGHT_TEXT;
          break;
        case 'startWater':
          demand = DEMO_FLOW;
          break;
        case 'stopWater':
          demand = 0;
          break;
        case 'reset':
          s = initialState();
          demand = DEMO_FLOW;
          runSeconds = 4 * 60;
          awaySeconds = 0;
          moveUntil = pairUntil = deadline = testUntil = 0;
          last = now;
          break;
      }
      return respond();
    },
  };
}

let shared: DemoHub | null = null;
/** The one demo valve box the whole app shares. */
export function getDemoHub(): DemoHub {
  if (!shared) shared = createDemoHub();
  return shared;
}
