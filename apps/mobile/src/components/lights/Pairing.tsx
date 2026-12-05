// Pairing a tap light and testing the colours. Used on the Taps tab and in setup step 4.
// The valve box sends its code for 20 s; the light learns it when its learn button is pressed.

import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import type { LightColour } from '@/lib/hub/types';
import { useApp } from '@/lib/store';
import { colors } from '@/theme';

export type PairPhase = 'idle' | 'sending' | 'asked' | 'paired';

/** Drives one pairing window: start it, watch the seconds count down, then ask if the light blinked. */
export function usePairingWindow() {
  const { hub, pairLights } = useApp();
  const [phase, setPhase] = useState<PairPhase>('idle');
  const [failed, setFailed] = useState(false);
  const started = useRef(0);
  const left = hub?.lights.pairing ?? 0;

  useEffect(() => {
    if (phase === 'sending' && left === 0 && started.current > 0 && Date.now() - started.current > 2500) setPhase('asked');
  }, [phase, left]);

  const start = async () => {
    setFailed(false);
    started.current = Date.now();
    setPhase('sending');
    if (!(await pairLights())) {
      setFailed(true);
      setPhase('idle');
    }
  };

  return {
    phase,
    left,
    failed,
    start,
    confirm: () => setPhase('paired'),
    retry: () => setPhase('idle'),
  };
}

/** The shrinking cyan bar and seconds left while the code is being sent. */
export function PairCountdown({ left, text }: { left: number; text: string }) {
  return (
    <View style={{ gap: 8 }} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="smallStrong">{text}</AppText>
        <AppText variant="monoSmall" color={colors.inkMuted}>{`${left} s`}</AppText>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.tint, overflow: 'hidden' }}>
        <View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, (left / 20) * 100)}%`, backgroundColor: colors.aqua }} />
      </View>
    </View>
  );
}

const TEST: { id: LightColour; label: string; dot: string; ring: string }[] = [
  { id: 'green', label: 'Green', dot: colors.green, ring: colors.green },
  { id: 'amber', label: 'Amber', dot: colors.amber, ring: colors.amber },
  { id: 'red', label: 'Red', dot: colors.red, ring: colors.red },
  { id: 'off', label: 'Off', dot: '#FFFFFF', ring: colors.placeholder },
];

/** Four buttons that send a test colour to every tap light. */
export function TestLights() {
  const { testLights } = useApp();
  const [sent, setSent] = useState<LightColour | null>(null);
  const [failed, setFailed] = useState(false);
  const send = async (c: LightColour) => {
    const ok = await testLights(c);
    setFailed(!ok);
    if (ok) setSent(c);
  };
  return (
    <View style={{ gap: 10 }}>
      <AppText variant="h2">Test all lights</AppText>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {TEST.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => void send(t.id)}
            accessibilityRole="button"
            accessibilityLabel={`Send ${t.label.toLowerCase()} to every light`}
            accessibilityState={{ selected: sent === t.id }}
            style={({ pressed }) => ({
              flex: 1,
              height: 44,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: sent === t.id ? colors.ocean : colors.fieldBorder,
              backgroundColor: pressed ? colors.tintSoft : colors.card,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            })}
          >
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.dot, borderWidth: 1.5, borderColor: t.ring }} />
            <AppText variant="small">{t.label}</AppText>
          </Pressable>
        ))}
      </View>
      <AppText variant="caption" color={failed ? colors.redText : colors.inkMuted}>
        {failed
          ? 'That didn’t reach the valve box. Try again.'
          : sent === null
            ? 'Each light should show the colour you pick.'
            : sent === 'off'
              ? 'Sent “off” to every light.'
              : `Sent ${sent} to every light.`}
      </AppText>
    </View>
  );
}
