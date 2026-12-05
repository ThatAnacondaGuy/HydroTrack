import { parseHubState } from './parse';
import type { HubClient, HubSettingsPatch, HubState, LightColour } from './types';

/** "hydrotrack.local" or "192.168.1.40" -> "http://hydrotrack.local". Empty input stays empty. */
export function normaliseBaseUrl(input: string): string {
  let s = input.trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  return s.replace(/\/+$/, '');
}

const query = (o: Record<string, string>): string => {
  const parts = Object.entries(o).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? '?' + parts.join('&') : '';
};

/** Talks to a real valve box on the home Wi-Fi. */
export function createHttpHub(baseUrl: string, timeoutMs = 4000): HubClient {
  const base = normaliseBaseUrl(baseUrl);

  async function call(path: string, method: 'GET' | 'POST' = 'GET'): Promise<HubState> {
    if (!base) throw new Error('No valve box address is set.');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(base + path, { method, signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`The valve box answered with error ${res.status}.`);
      return parseHubState(await res.json());
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        throw new Error('The valve box did not answer. Check that your phone is on the home Wi-Fi.');
      }
      if (e instanceof Error) throw e;
      throw new Error(String(e));
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    getState: () => call('/api/state'),
    setValve: (action) => call('/api/valve' + query({ action }), 'POST'),
    dismiss: () => call('/api/dismiss', 'POST'),
    setSettings: (p: HubSettingsPatch) => {
      const o: Record<string, string> = {};
      if (p.away !== undefined) o.away = p.away ? '1' : '0';
      if (p.autoClose !== undefined) o.auto = p.autoClose ? '1' : '0';
      if (p.budget !== undefined) o.budget = String(Math.round(p.budget));
      if (p.runLimit !== undefined) o.runLimit = String(Math.round(p.runLimit));
      return call('/api/settings' + query(o), 'POST');
    },
    pairLights: () => call('/api/lights' + query({ action: 'pair' }), 'POST'),
    testLights: (colour: LightColour) => call('/api/lights' + query({ action: 'test', colour }), 'POST'),
  };
}
