import { View } from 'react-native';

import { stateStyle, type StateColour } from '@/theme';

import { AppText } from './AppText';

/** A pill with a coloured dot, e.g. "On track · tap lights green". Matches the tap-light colours. */
export function StateChip({ state, label }: { state: StateColour; label: string }) {
  const s = stateStyle[state];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 32,
        paddingHorizontal: 12,
        borderRadius: 999,
        backgroundColor: s.bg,
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.dot }} />
      <AppText variant="smallStrong" color={s.ink} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

/** A small coloured dot, for status lines. */
export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}
