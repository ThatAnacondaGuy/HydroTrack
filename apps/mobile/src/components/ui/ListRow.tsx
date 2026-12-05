import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { colors } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  subtitleColor?: string;
  /** Small text just left of the value, e.g. "6% less than last". */
  hint?: string;
  hintColor?: string;
  /** The number on the right, in the mono face. */
  value?: string;
  valueColor?: string;
  /** Something before the title: a badge or an icon circle. */
  left?: ReactNode;
  /** Something after the value, instead of a chevron. */
  right?: ReactNode;
  href?: Href;
  onPress?: () => void;
  /** No divider below the last row in a list. */
  last?: boolean;
  minHeight?: number;
  accessibilityLabel?: string;
}

/** A row in a white list card. Tappable when it has href or onPress, and then it shows a chevron. */
export function ListRow({
  title,
  subtitle,
  subtitleColor = colors.inkMuted,
  hint,
  hintColor = colors.inkMuted,
  value,
  valueColor = colors.ink,
  left,
  right,
  href,
  onPress,
  last,
  minHeight = 48,
  accessibilityLabel,
}: ListRowProps) {
  const tappable = !!href || !!onPress;
  const press = () => {
    if (onPress) onPress();
    else if (href) router.push(href);
  };
  const body = (
    <>
      {left}
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <AppText variant="body" style={{ fontSize: 15 }}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={subtitleColor}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {hint ? (
        <AppText variant="captionStrong" color={hintColor}>
          {hint}
        </AppText>
      ) : null}
      {value ? (
        <AppText variant="mono" color={valueColor}>
          {value}
        </AppText>
      ) : null}
      {right ?? (tappable ? <Icon name="chevronRight" size={16} color={colors.inkMuted} strokeWidth={2} /> : null)}
    </>
  );
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    minHeight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: last ? 0 : 1,
    borderBottomColor: colors.hairline,
  };
  if (!tappable) return <View style={style}>{body}</View>;
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, hint, value].filter(Boolean).join(', ')}
      style={({ pressed }) => [style, pressed ? { backgroundColor: colors.tintSoft } : null]}
    >
      {body}
    </Pressable>
  );
}
