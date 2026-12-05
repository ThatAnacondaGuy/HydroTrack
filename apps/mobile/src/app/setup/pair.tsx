import { useState } from 'react';
import { View } from 'react-native';

import { PairCountdown, TestLights, usePairingWindow } from '@/components/lights/Pairing';
import { SetupHeader, SetupTitle } from '@/components/setup/parts';
import { AppText, Button, Card, Icon, Notice, Screen } from '@/components/ui';
import { askForNotifications } from '@/lib/notify';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

const STEPS = [
  'Open the light and find the small learn button on its receiver.',
  'Tap Start pairing. The valve box sends its code for 20 s, and its ring spins cyan.',
  'Press the learn button the way its leaflet says.',
];

export default function SetupPairScreen() {
  const { settings, updateSettings, setHubSettings } = useApp();
  const taps = settings.taps;
  const [current, setCurrent] = useState(0); // index into taps
  const [paired, setPaired] = useState<number[]>([]);
  const [finishing, setFinishing] = useState(false);
  const pair = usePairingWindow();
  const allDone = current >= taps.length;
  const tap = taps[current];

  const confirm = () => {
    pair.confirm();
    if (tap) setPaired((p) => (p.includes(tap.num) ? p : [...p, tap.num]));
  };
  const nextTap = () => {
    pair.retry();
    setCurrent((c) => c + 1);
  };
  const finish = async () => {
    setFinishing(true);
    await setHubSettings({ budget: settings.household.people * 135 });
    await askForNotifications();
    // Leaving setup: the root layout's guard swaps in the app's tabs.
    updateSettings({ setupDone: true });
  };

  return (
    <Screen header={<SetupHeader step={4} />} footer={<Button label="Finish setup" loading={finishing} onPress={() => void finish()} />}>
      <SetupTitle title="Pair the tap lights" line="Do this once per light, before you close it up." />

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {taps.map((t, i) => {
            const done = paired.includes(t.num);
            const now = !done && i === current;
            return (
              <View
                key={t.num}
                accessible
                accessibilityLabel={`Tap ${t.num}, ${done ? 'paired' : now ? 'pairing now' : 'waiting'}`}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  borderWidth: now ? 2 : 1,
                  borderColor: done ? '#86EFAC' : now ? colors.ocean : colors.border,
                  backgroundColor: done ? colors.greenBg : now ? colors.card : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {done ? (
                  <Icon name="check" size={18} color={colors.greenText} strokeWidth={2.5} />
                ) : (
                  <AppText color={now ? colors.ocean : colors.inkMuted} style={{ fontFamily: fonts.mono600, fontSize: 14 }}>
                    {String(t.num)}
                  </AppText>
                )}
              </View>
            );
          })}
        </View>
        <AppText variant="caption" color={colors.inkMuted}>{`${paired.length} of ${taps.length} paired`}</AppText>
      </View>

      <Card gap={12} accessibilityLiveRegion="polite">
        <AppText variant="h2" style={{ fontFamily: fonts.display700, fontSize: 18, lineHeight: 24 }}>
          {allDone ? `All ${taps.length} tap lights done` : `Tap ${tap?.num} · ${tap?.name}`}
        </AppText>
        {!allDone && pair.phase !== 'paired' ? (
          <View style={{ gap: 6 }}>
            {STEPS.map((s, i) => (
              <View key={s} style={{ flexDirection: 'row', gap: 8 }}>
                <AppText variant="small" color={colors.inkBody} style={{ width: 16 }}>{`${i + 1}.`}</AppText>
                <AppText variant="small" color={colors.inkBody} style={{ flex: 1 }}>
                  {s}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}

        {allDone ? (
          <Notice tone="success" icon="check">
            Turn any tap on. Its light glows green while you’re under today’s budget.
          </Notice>
        ) : pair.phase === 'idle' ? (
          <Button size="md" label="Start pairing" onPress={() => void pair.start()} />
        ) : pair.phase === 'sending' ? (
          <View style={{ gap: 10 }}>
            <PairCountdown left={pair.left} text="Sending the code…" />
            <Button size="md" label="Its light blinked: paired" onPress={confirm} />
          </View>
        ) : pair.phase === 'asked' ? (
          <View style={{ gap: 10 }}>
            <AppText variant="bodyStrong">Time’s up. Did its light blink?</AppText>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button flex size="md" variant="secondary" label="Try again" onPress={pair.retry} />
              <Button flex size="md" label="Yes, paired" onPress={confirm} />
            </View>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Notice tone="success" icon="check">{`Paired. Turn Tap ${tap?.num} on: its light should glow green.`}</Notice>
            <Button size="md" label={current + 1 < taps.length ? `Pair Tap ${taps[current + 1].num}` : 'Done'} onPress={nextTap} />
          </View>
        )}
        {pair.failed ? (
          <AppText variant="caption" color={colors.redText}>
            The valve box didn’t start pairing. Check the Wi-Fi and try again.
          </AppText>
        ) : null}
        {!allDone && pair.phase === 'idle' ? (
          <Button variant="ghost" size="sm" label="Skip this light for now" onPress={nextTap} />
        ) : null}
      </Card>

      <Card>
        <TestLights />
      </Card>
    </Screen>
  );
}
