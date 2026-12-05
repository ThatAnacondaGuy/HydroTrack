// The Home hero: today's budget drawn as a water tank. The water level is the water LEFT today.
// The surface ripples only while water is running, and stays still when reduced motion is on.

import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { AppText, StateChip } from '@/components/ui';
import { BUDGET_CHIP, fmt, waterLeft } from '@/lib/derive';
import { colors, fonts } from '@/theme';

const H = 248;
const STRIP = 700; // two copies of a 350-wide stretch, so a 350 shift loops seamlessly
const CREST = 'M0 12 Q 43.75 4 87.5 12 T 175 12 T 262.5 12 T 350 12 T 437.5 12 T 525 12 T 612.5 12 T 700 12';
const FRONT = `${CREST} V 24 H 0 Z`;
const BACK = 'M0 12 Q 43.75 20 87.5 12 T 175 12 T 262.5 12 T 350 12 T 437.5 12 T 525 12 T 612.5 12 T 700 12 V 24 H 0 Z';

export function Tank({ used, budget, running }: { used: number; budget: number; running: boolean }) {
  const w = waterLeft(used, budget);
  const reduce = useReducedMotion();
  const level = useSharedValue(w.level);
  const front = useSharedValue(0);
  const back = useSharedValue(-350);

  useEffect(() => {
    level.set(reduce ? w.level : withTiming(w.level, { duration: 900, easing: Easing.out(Easing.exp) }));
  }, [w.level, reduce, level]);

  const moving = running && !reduce;
  useEffect(() => {
    if (moving) {
      front.set(0);
      front.set(withRepeat(withTiming(-350, { duration: 7000, easing: Easing.linear }), -1, false));
      back.set(-350);
      back.set(withRepeat(withTiming(0, { duration: 11000, easing: Easing.linear }), -1, false));
    } else {
      cancelAnimation(front);
      cancelAnimation(back);
    }
  }, [moving, front, back]);

  const waterStyle = useAnimatedStyle(() => ({ height: level.get() * H }));
  const frontStyle = useAnimatedStyle(() => ({ transform: [{ translateX: front.get() }] }));
  const backStyle = useAnimatedStyle(() => ({ transform: [{ translateX: back.get() }] }));

  const label = w.over
    ? `Over today’s budget by ${fmt(-w.left)} litres. ${fmt(used)} of ${fmt(w.budget)} used. ${BUDGET_CHIP.red}.`
    : `Water left today: ${fmt(w.left)} litres of ${fmt(w.budget)}. ${BUDGET_CHIP[w.state]}.`;

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={label}
      style={{ height: H, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.tankEmpty }}
    >
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0 }, waterStyle]}>
        <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%">
          <Defs>
            <LinearGradient id="water" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.tankWater} />
              <Stop offset="1" stopColor={colors.tankDeep} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#water)" />
        </Svg>
        {w.level > 0.01 ? (
          <>
            <Animated.View style={[{ position: 'absolute', left: 0, top: -17, width: STRIP, height: 24 }, backStyle]}>
              <Svg width={STRIP} height={24}>
                <Path d={BACK} fill={colors.tankCrest} fillOpacity={0.45} />
              </Svg>
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', left: 0, top: -12, width: STRIP, height: 24 }, frontStyle]}>
              <Svg width={STRIP} height={24}>
                <Path d={FRONT} fill={colors.tankWater} />
                <Path d={CREST} fill="none" stroke={colors.tankLine} strokeOpacity={0.6} strokeWidth={1.5} />
              </Svg>
            </Animated.View>
          </>
        ) : null}
      </Animated.View>

      {[0.25, 0.5, 0.75].map((t) => (
        <View
          key={t}
          style={{ position: 'absolute', right: 0, bottom: `${t * 100}%`, width: 12, height: 2, borderRadius: 1, backgroundColor: '#BAE6FD', opacity: 0.5 }}
        />
      ))}

      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, paddingTop: 18, paddingHorizontal: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <AppText variant="title" color={colors.onBlue} style={{ fontSize: 14 }}>
            {w.over ? 'Over today’s budget' : 'Water left today'}
          </AppText>
          <AppText variant="mono" color={colors.onBlue} style={{ fontSize: 13 }}>
            {w.over ? 'Tank empty' : `${w.pctLeft}% left`}
          </AppText>
        </View>
        <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <AppText color="#FFFFFF" style={{ fontFamily: fonts.display800, fontSize: 64, lineHeight: 70, letterSpacing: -1.5 }}>
            {fmt(Math.abs(w.left))}
          </AppText>
          <AppText color="#FFFFFF" style={{ fontFamily: fonts.display700, fontSize: 24, lineHeight: 30 }}>
            L
          </AppText>
        </View>
        <AppText variant="body" color={colors.onBlue} style={{ marginTop: 4 }}>
          {`${fmt(used)} of ${fmt(w.budget)} L used · refills at midnight`}
        </AppText>
        <View style={{ marginTop: 'auto' }}>
          <StateChip state={w.state} label={BUDGET_CHIP[w.state]} />
        </View>
      </View>
    </View>
  );
}
