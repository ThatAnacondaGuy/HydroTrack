import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ValveDrawing } from '@/components/valve/ValveDrawing';
import {
  AppText,
  Button,
  Card,
  ConnectionBanner,
  Dot,
  Icon,
  ListRow,
  Screen,
  ScreenHeader,
  Segmented,
  SectionTitle,
  SwitchRow,
} from '@/components/ui';
import { fmt, tdsVerdict } from '@/lib/derive';
import type { ValveState } from '@/lib/hub/types';
import { useApp } from '@/lib/store';
import { colors } from '@/theme';

const TITLE: Record<ValveState, { text: string; color: string }> = {
  open: { text: 'Water on', color: colors.ink },
  closing: { text: 'Closing…', color: '#92400E' },
  opening: { text: 'Opening…', color: '#92400E' },
  closed: { text: 'Water off', color: colors.redDeep },
  fault: { text: 'Valve stuck', color: colors.redDeep },
};

const VERDICT_INK = { green: colors.greenText, amber: colors.amberText, red: colors.redText } as const;

export default function ValveScreen() {
  const { hub, isDemo, status, settings, setValve, setHubSettings } = useApp();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const statusLine = isDemo
    ? { dot: colors.purple, text: 'Demo valve box · sample data' }
    : status === 'offline'
      ? { dot: colors.amber, text: 'Not reachable right now' }
      : { dot: colors.green, text: 'Online on home Wi-Fi · works without internet' };

  const header = (
    <ScreenHeader
      title="Valve box"
      subtitle={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Dot color={statusLine.dot} size={7} />
          <AppText variant="caption" color={colors.inkMuted}>
            {statusLine.text}
          </AppText>
        </View>
      }
    />
  );

  if (!hub) {
    return (
      <Screen header={header}>
        <ConnectionBanner />
        <Card style={{ alignItems: 'center', paddingVertical: 40 }} gap={12}>
          <ActivityIndicator color={colors.ocean} />
          <AppText variant="body" color={colors.inkMuted}>
            Connecting to the valve box…
          </AppText>
        </Card>
      </Screen>
    );
  }

  const v = hub.valve;
  const caption = confirming
    ? 'Every tap in the home stops within a few seconds.'
    : v === 'open'
      ? 'Valve open · the ring on the box glows dim white'
      : v === 'closing' || v === 'opening'
        ? 'The ring on the box spins amber while the valve turns'
        : v === 'closed'
          ? `${hub.reason || 'Closed'} · the ring glows red`
          : 'It didn’t reach its position. Check its 12 V supply and wires. The ring blinks red.';

  const act = async (action: 'open' | 'close') => {
    setBusy(true);
    const ok = await setValve(action);
    setBusy(false);
    setFailed(!ok);
    setConfirming(false);
  };

  const limits = [10, 20, 30].includes(hub.runLimit) ? [10, 20, 30] : [10, 20, 30, hub.runLimit].sort((a, b) => a - b);
  const tds = tdsVerdict(hub.tds);

  return (
    <Screen header={header}>
      <ConnectionBanner />

      <Card gap={16} style={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <ValveDrawing state={v} label={`Valve ${TITLE[v].text.toLowerCase()}`} />
          <View style={{ flex: 1, gap: 4 }} accessibilityLiveRegion="polite">
            <AppText variant="h1" color={confirming ? colors.ink : TITLE[v].color}>
              {confirming ? 'Close the water?' : TITLE[v].text}
            </AppText>
            <AppText variant="small" color={colors.inkMuted}>
              {caption}
            </AppText>
          </View>
        </View>
        {confirming ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button flex variant="secondary" label="Cancel" onPress={() => setConfirming(false)} />
            <Button flex variant="danger" label="Close now" loading={busy} onPress={() => void act('close')} />
          </View>
        ) : v === 'open' ? (
          <Button label="Close water" onPress={() => setConfirming(true)} />
        ) : v === 'closed' || v === 'fault' ? (
          <Button label="Open water" loading={busy} onPress={() => void act('open')} />
        ) : (
          <Button label={v === 'closing' ? 'Closing…' : 'Opening…'} disabled />
        )}
        {failed ? (
          <AppText variant="caption" color={colors.redText}>
            That didn’t reach the valve box. Check the Wi-Fi and try again.
          </AppText>
        ) : null}
      </Card>

      <Card padding={0}>
        <SwitchRow
          title="Away mode"
          caption="Closes the valve if water runs for 5 s while everyone is out"
          value={hub.away}
          onColor={colors.purple}
          onValueChange={(away) => void setHubSettings({ away })}
        />
        <SwitchRow
          title="Close a tap left running"
          caption={
            hub.autoClose
              ? `Warns you, then closes after ${hub.runLimit} min of non-stop flow`
              : 'Off: you still get a warning, but the water stays on'
          }
          value={hub.autoClose}
          onValueChange={(autoClose) => void setHubSettings({ autoClose })}
          last={!hub.autoClose}
        />
        {hub.autoClose ? (
          <View style={{ paddingHorizontal: 12, paddingBottom: 14 }}>
            <Segmented
              accessibilityLabel="Close after"
              options={limits.map((m) => ({ value: String(m), label: `${m} min` }))}
              value={String(hub.runLimit)}
              onChange={(m) => void setHubSettings({ runLimit: Number(m) })}
            />
          </View>
        ) : null}
      </Card>

      <SectionTitle>In the valve box now</SectionTitle>
      <Card padding={0}>
        <ListRow title="Flow" value={`${hub.flow.toFixed(1)} L/min`} />
        <ListRow title="Water temperature" value={hub.temp === null ? 'No sensor' : `${hub.temp.toFixed(1)} °C`} />
        <ListRow
          title="Dissolved solids (TDS)"
          subtitle={`${tds.label} · limit 500 ppm (BIS IS 10500)`}
          subtitleColor={VERDICT_INK[tds.state]}
          value={`${fmt(hub.tds)} ppm`}
          last
        />
      </Card>

      <Card padding={0}>
        <ListRow
          title="Tap lights"
          subtitle={`${settings.taps.length} lights · ${hub.colour === 'off' ? 'off' : `glowing ${hub.colour} while water runs`} · radio use ${hub.lights.duty.toFixed(1)}% of the 10% limit`}
          left={
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.greenBg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="sun" size={20} color={colors.greenText} />
            </View>
          }
          onPress={() => router.push('/taps')}
          minHeight={60}
          last
        />
      </Card>
    </Screen>
  );
}
