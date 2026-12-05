import { Pressable, View } from 'react-native';

import { colors } from '@/theme';

import { AppText } from './AppText';

export interface SegmentedProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Read out before the options, e.g. "Period". */
  accessibilityLabel: string;
}

/** Two to four choices in one rounded track, like Day / Week / Month. Each segment is 44 pt tall. */
export function Segmented<T extends string>({ options, value, onChange, accessibilityLabel }: SegmentedProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: colors.track }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.label}
            style={{
              flex: 1,
              height: 44,
              minWidth: 58,
              paddingHorizontal: 10,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? colors.card : 'transparent',
            }}
          >
            <AppText variant="smallStrong" color={on ? colors.ocean : colors.inkMuted}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
