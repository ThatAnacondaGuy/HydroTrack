import { Switch, View } from 'react-native';

import { colors } from '@/theme';

import { AppText } from './AppText';

export interface SwitchRowProps {
  title: string;
  caption?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
  /** Track colour when on; ocean blue by default, purple for away mode. */
  onColor?: string;
  last?: boolean;
}

/** A settings row with a switch. The whole row is labelled by its title. */
export function SwitchRow({ title, caption, value, onValueChange, disabled, onColor = colors.ocean, last }: SwitchRowProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 52,
        paddingVertical: 10,
        paddingLeft: 16,
        paddingRight: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.hairline,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="title">{title}</AppText>
        {caption ? (
          <AppText variant="caption" color={colors.inkMuted}>
            {caption}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={title}
        accessibilityHint={caption}
        trackColor={{ false: colors.switchOff, true: onColor }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={colors.switchOff}
      />
    </View>
  );
}
