// Pieces shared by the 4 setup screens.

import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';

import { AppText, Icon, StepProgress } from '@/components/ui';
import { colors } from '@/theme';

/** Back button (except on step 1) and the progress bars. */
export function SetupHeader({ step, note, noBack }: { step: number; note?: string; noBack?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: noBack ? 20 : 10, paddingRight: 20, paddingTop: 12, minHeight: 56 }}>
      {noBack ? null : (
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/setup'))}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.tint : 'transparent' })}
        >
          <Icon name="back" size={22} strokeWidth={2} />
        </Pressable>
      )}
      <StepProgress step={step} note={note} />
    </View>
  );
}

export function SetupTitle({ title, line }: { title: string; line: string }) {
  return (
    <View style={{ gap: 6, marginTop: 4, marginBottom: 4 }}>
      <AppText variant="h1Large">{title}</AppText>
      <AppText variant="body" color={colors.inkBody}>
        {line}
      </AppText>
    </View>
  );
}

/** Minus / number / plus, each 44 pt. */
export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  const btn = (pressed: boolean) => ({
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: pressed ? colors.tintSoft : colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityLabel={label}>
      <Pressable onPress={() => onChange(Math.max(min, value - 1))} accessibilityRole="button" accessibilityLabel={`One fewer, now ${value}`} style={({ pressed }) => btn(pressed)}>
        <Icon name="minus" size={18} strokeWidth={2} />
      </Pressable>
      <AppText variant="mono" style={{ minWidth: 40, textAlign: 'center', fontSize: 20, lineHeight: 26 }} accessibilityLiveRegion="polite">
        {String(value)}
      </AppText>
      <Pressable onPress={() => onChange(Math.min(max, value + 1))} accessibilityRole="button" accessibilityLabel={`One more, now ${value}`} style={({ pressed }) => btn(pressed)}>
        <Icon name="plus" size={18} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const DOTS = [0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => ({
  x: 36 + 16 * Math.cos((deg * Math.PI) / 180),
  y: 36 + 16 * Math.sin((deg * Math.PI) / 180),
  o: [1, 0.85, 0.7, 0.55, 0.42, 0.32, 0.24, 0.18][i],
}));

/** The valve box seen from the front: its 8-LED ring spins cyan until it's connected. */
export function BoxRing({ connected }: { connected: boolean }) {
  const reduce = useReducedMotion();
  const turn = useSharedValue(0);
  const spin = !connected && !reduce;
  useEffect(() => {
    if (spin) {
      turn.set(0);
      turn.set(withRepeat(withTiming(360, { duration: 1200, easing: Easing.linear }), -1, false));
    } else {
      cancelAnimation(turn);
    }
  }, [spin, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <View style={{ width: 72, height: 72 }} accessible accessibilityRole="image" accessibilityLabel={connected ? 'Valve box ring glowing dim white' : 'Valve box ring spinning cyan'}>
      <Svg width={72} height={72}>
        <Rect x={4} y={4} width={64} height={64} rx={14} fill="#F1F5F9" stroke={colors.fieldBorder} strokeWidth={1.5} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: 72, height: 72 }, style]}>
        <Svg width={72} height={72}>
          {DOTS.map((d) => (
            <Circle
              key={`${d.x}-${d.y}`}
              cx={d.x}
              cy={d.y}
              r={3.5}
              fill={connected ? '#FFFFFF' : colors.aqua}
              fillOpacity={connected ? 1 : d.o}
              stroke={connected ? '#94A3B8' : 'none'}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}
