// A ball valve seen from the side. The bore turns 0° open, 45° while moving, 90° closed.

import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';

import type { ValveState } from '@/lib/hub/types';
import { colors } from '@/theme';

const LOOK: Record<ValveState, { angle: number; ink: string; down: string }> = {
  open: { angle: 0, ink: colors.ocean, down: colors.tankLine },
  closing: { angle: 45, ink: colors.amberText, down: '#BAE6FD' },
  opening: { angle: 45, ink: colors.amberText, down: '#BAE6FD' },
  closed: { angle: 90, ink: colors.redText, down: colors.border },
  fault: { angle: 90, ink: colors.redText, down: colors.border },
};

export function ValveDrawing({ state, label }: { state: ValveState; label: string }) {
  const look = LOOK[state];
  const reduce = useReducedMotion();
  const angle = useSharedValue(look.angle);
  useEffect(() => {
    angle.set(reduce ? look.angle : withTiming(look.angle, { duration: 1200, easing: Easing.out(Easing.exp) }));
  }, [look.angle, reduce, angle]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: 64, height: 64 }}>
      <Svg width={64} height={64} viewBox="0 0 64 64">
        <Rect x={2} y={25} width={20} height={14} rx={3} fill={colors.tankLine} />
        <Rect x={42} y={25} width={20} height={14} rx={3} fill={look.down} />
        <Circle cx={32} cy={32} r={15} fill="#FFFFFF" stroke={look.ink} strokeWidth={2.5} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: 64, height: 64 }, turn]}>
        <Svg width={64} height={64} viewBox="0 0 64 64">
          <Rect x={19} y={28} width={26} height={8} rx={4} fill={look.ink} />
        </Svg>
      </Animated.View>
    </View>
  );
}
