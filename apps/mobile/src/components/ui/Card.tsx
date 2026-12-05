import { View, type ViewProps } from 'react-native';

import { colors, radius } from '@/theme';

export type CardTone = 'default' | 'tint' | 'green' | 'amber' | 'red' | 'blue';

const TONES: Record<CardTone, { backgroundColor: string; borderColor: string }> = {
  default: { backgroundColor: colors.card, borderColor: colors.border },
  tint: { backgroundColor: colors.tint, borderColor: colors.tint },
  green: { backgroundColor: colors.greenBg, borderColor: colors.greenBorder },
  amber: { backgroundColor: colors.amberBg, borderColor: colors.amberBorder },
  red: { backgroundColor: colors.redBg, borderColor: colors.redBorder },
  blue: { backgroundColor: colors.ocean, borderColor: colors.ocean },
};

export interface CardProps extends ViewProps {
  tone?: CardTone;
  /** 16 by default; 0 for lists whose rows bring their own padding. */
  padding?: number;
  gap?: number;
}

/** A rounded panel: white with a hairline border, or a tinted tone. Never nest cards. */
export function Card({ tone = 'default', padding = 16, gap, style, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      style={[{ borderRadius: radius.card, borderWidth: 1, padding, gap, overflow: 'hidden' }, TONES[tone], style]}
    />
  );
}
