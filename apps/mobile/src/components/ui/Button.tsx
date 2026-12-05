import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'away';
export type ButtonSize = 'lg' | 'md' | 'sm';

const HEIGHT: Record<ButtonSize, number> = { lg: 52, md: 48, sm: 44 };
const RADIUS: Record<ButtonSize, number> = { lg: 16, md: 14, sm: 12 };

const LOOK: Record<ButtonVariant, { bg: string; pressed: string; ink: string; border: string }> = {
  primary: { bg: colors.ocean, pressed: colors.oceanDark, ink: '#FFFFFF', border: colors.ocean },
  secondary: { bg: colors.card, pressed: colors.tintSoft, ink: colors.ink, border: colors.fieldBorder },
  danger: { bg: colors.redText, pressed: colors.redDeep, ink: '#FFFFFF', border: colors.redText },
  ghost: { bg: 'transparent', pressed: colors.tint, ink: colors.ocean, border: 'transparent' },
  away: { bg: colors.purpleBg, pressed: '#DDD6FE', ink: colors.purpleInk, border: colors.purple },
};

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  disabled?: boolean;
  /** Shows a spinner and blocks presses. */
  loading?: boolean;
  /** For toggle buttons: announced as pressed or not. */
  selected?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  flex?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconRight,
  disabled,
  loading,
  selected,
  accessibilityLabel,
  accessibilityHint,
  style,
  flex,
}: ButtonProps) {
  const look = LOOK[variant];
  const off = disabled || loading;
  const ink = off ? colors.inkMuted : look.ink;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!off, busy: !!loading, selected }}
      style={({ pressed }) => [
        {
          height: HEIGHT[size],
          borderRadius: RADIUS[size],
          borderWidth: 1,
          borderColor: off ? colors.border : look.border,
          backgroundColor: off ? colors.border : pressed ? look.pressed : look.bg,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        },
        flex ? { flex: 1 } : null,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={ink} /> : icon ? <Icon name={icon} size={20} color={ink} /> : null}
      <AppText
        variant="bodyStrong"
        color={ink}
        style={{ fontFamily: fonts.body600, fontSize: size === 'sm' ? 14 : 15 }}
        numberOfLines={1}
      >
        {label}
      </AppText>
      {iconRight && !loading ? (
        <View>
          <Icon name={iconRight} size={18} color={ink} strokeWidth={2} />
        </View>
      ) : null}
    </Pressable>
  );
}
