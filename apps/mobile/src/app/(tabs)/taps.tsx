import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { PairCountdown, TestLights, usePairingWindow } from '@/components/lights/Pairing';
import { AppText, Button, Card, ConnectionBanner, DemoBadge, Dot, Icon, Notice, Screen } from '@/components/ui';
import { DEMO_MAIN_PIPE_TODAY, DEMO_TAPS_TODAY } from '@/lib/demo-data';
import { budgetState } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors, fonts, stateStyle, type StateColour } from '@/theme';

const SWATCHES: { state: StateColour; label: string; range: string }[] = [
  { state: 'green', label: 'Green', range: 'under 75%' },
  { state: 'amber', label: 'Amber', range: '75–100%' },
  { state: 'red', label: 'Red', range: 'over budget' },
];

function PairCard() {
  const pair = usePairingWindow();
  return (
    <Card gap={14}>
      {pair.phase === 'idle' ? (
        <Button variant="secondary" size="md" icon="plus" label="Pair a new light" onPress={() => void pair.start()} />
      ) : null}
      {pair.phase === 'sending' ? <PairCountdown left={pair.left} text="Press the learn button on the light now." /> : null}
      {pair.phase === 'asked' ? (
        <View style={{ gap: 10 }}>
          <AppText variant="bodyStrong">Did its light blink?</AppText>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button flex size="md" variant="secondary" label="Try again" onPress={pair.retry} />
            <Button flex size="md" label="Yes, paired" onPress={pair.confirm} />
          </View>
        </View>
      ) : null}
      {pair.phase === 'paired' ? (
        <View style={{ gap: 10 }}>
          <Notice tone="success" icon="check">
            Paired. Turn that tap on: its light should glow with today’s colour.
          </Notice>
          <Button variant="ghost" size="sm" label="Pair another light" onPress={pair.retry} />
        </View>
      ) : null}
      {pair.failed ? (
        <AppText variant="caption" color={colors.redText}>
          The valve box didn’t start pairing. Check the Wi-Fi and try again.
        </AppText>
      ) : null}
      <View style={{ height: 1, backgroundColor: colors.hairline }} />
      <TestLights />
    </Card>
  );
}

export default function TapsScreen() {
  const { hub, isDemo, settings, updateSettings } = useApp();
  const [editing, setEditing] = useState(false);
  const [names, setNames] = useState<string[]>([]);

  const startEdit = () => {
    setNames(settings.taps.map((t) => t.name));
    setEditing(true);
  };
  const save = () => {
    updateSettings({ taps: settings.taps.map((t, i) => ({ ...t, name: (names[i] ?? '').trim() || `Tap ${t.num}` })) });
    setEditing(false);
  };
  const now: StateColour | null = hub ? budgetState(hub.today, hub.budget) : null;

  return (
    <Screen inTabs>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText variant="h1">Taps</AppText>
        <Pressable
          onPress={editing ? save : startEdit}
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Done editing names' : 'Edit names'}
          style={{ height: 44, justifyContent: 'center', paddingHorizontal: 4 }}
        >
          <AppText variant="bodyStrong" color={colors.ocean}>
            {editing ? 'Done' : 'Edit names'}
          </AppText>
        </Pressable>
      </View>
      <DemoBadge />
      <ConnectionBanner />
      {!isDemo ? (
        <Notice>
          Use per tap, which tap is running and drip alerts need a small transmitter in each tap light (a planned add-on). Your home total is measured at the main pipe.
        </Notice>
      ) : null}

      <Card padding={0}>
        {settings.taps.map((t, i) => {
          const d = isDemo ? DEMO_TAPS_TODAY.find((x) => x.num === t.num) : undefined;
          const running = d?.status === 'running';
          const dripping = d?.status === 'dripping';
          const badge = running
            ? { bg: colors.ocean, ink: '#FFFFFF' }
            : dripping
              ? { bg: colors.amberBg, ink: colors.amberInk }
              : { bg: colors.tint, ink: colors.tintInk };
          return (
            <View
              key={t.num}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 64,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.hairline,
                backgroundColor: running ? colors.tintSoft : 'transparent',
              }}
            >
              <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: badge.bg }}>
                <AppText color={badge.ink} style={{ fontFamily: fonts.mono600, fontSize: 15 }} accessibilityLabel={`Tap ${t.num}`}>
                  {String(t.num)}
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                {editing ? (
                  <TextInput
                    value={names[i] ?? ''}
                    onChangeText={(v) => setNames((n) => n.map((x, j) => (j === i ? v : x)))}
                    placeholder="Where is it?"
                    placeholderTextColor={colors.placeholder}
                    accessibilityLabel={`Tap ${t.num} name`}
                    style={{ height: 44, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: 10, paddingHorizontal: 12, fontFamily: fonts.body500, fontSize: 15, color: colors.ink }}
                  />
                ) : (
                  <AppText variant="title">{t.name}</AppText>
                )}
                {!editing && d ? (
                  running ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Dot color={colors.aqua} size={7} />
                      <AppText variant="captionStrong" color={colors.aquaText}>{`Running · ${(d.flow ?? 0).toFixed(1)} L/min`}</AppText>
                    </View>
                  ) : dripping ? (
                    <Pressable onPress={() => router.push('/alerts')} accessibilityRole="button" accessibilityLabel={`Dripping since ${d.since}. Open alerts`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Dot color={colors.amber} size={7} />
                      <AppText variant="captionStrong" color={colors.amberText}>{`Dripping since ${d.since}`}</AppText>
                    </Pressable>
                  ) : (
                    <AppText variant="caption" color={colors.inkMuted}>
                      {'Off'}
                      {d.batteryLow ? <AppText variant="captionStrong" color={colors.amberText}>{' · battery low, change the 3 AA cells'}</AppText> : null}
                    </AppText>
                  )
                ) : null}
                {!editing && !d && hub ? (
                  <AppText variant="caption" color={colors.inkMuted}>
                    {hub.colour === 'off' ? 'Light off' : `Glows ${hub.colour} while water runs`}
                  </AppText>
                ) : null}
              </View>
              {d && !editing ? (
                <View style={{ alignItems: 'flex-end', gap: 1 }}>
                  <AppText variant="mono">{`${d.litres} L`}</AppText>
                  <AppText variant="tiny" color={colors.inkMuted}>
                    today
                  </AppText>
                </View>
              ) : null}
            </View>
          );
        })}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10 }}>
          <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' }}>
            <Icon name="pipe" size={18} color={colors.inkMuted} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="title">Toilets and washer</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              No light · counted at the main pipe
            </AppText>
          </View>
          {isDemo ? (
            <View style={{ alignItems: 'flex-end', gap: 1 }}>
              <AppText variant="mono">{`${DEMO_MAIN_PIPE_TODAY} L`}</AppText>
              <AppText variant="tiny" color={colors.inkMuted}>
                today
              </AppText>
            </View>
          ) : null}
        </View>
      </Card>

      <Card gap={10}>
        <View style={{ gap: 2 }}>
          <AppText variant="h2">Every light shows the same colour</AppText>
          <AppText variant="small" color={colors.inkBody}>
            The valve box sends it while water runs, based on today’s budget.
          </AppText>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {SWATCHES.map((s) => {
            const on = s.state === now;
            const st = stateStyle[s.state];
            return (
              <View
                key={s.state}
                accessible
                accessibilityLabel={`${s.label}, ${s.range}${on ? ', now' : ''}`}
                style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, borderWidth: on ? 2 : 1, borderColor: on ? st.dot : colors.border, backgroundColor: on ? st.bg : colors.card, gap: 2 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Dot color={st.dot} size={10} />
                  <AppText variant="smallStrong" color={on ? st.ink : colors.ink}>
                    {s.label}
                  </AppText>
                </View>
                <AppText variant="tiny" color={on ? st.ink : colors.inkMuted}>
                  {on ? `${s.range} · now` : s.range}
                </AppText>
              </View>
            );
          })}
        </View>
      </Card>

      <PairCard />
    </Screen>
  );
}
