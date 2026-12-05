import { Text, type TextProps, type TextStyle } from 'react-native';

import { colors, fonts } from '@/theme';

export type TextVariant =
  | 'h1'
  | 'h1Large'
  | 'h2'
  | 'title'
  | 'body'
  | 'bodyStrong'
  | 'small'
  | 'smallStrong'
  | 'caption'
  | 'captionStrong'
  | 'tiny'
  | 'tinyStrong'
  | 'mono'
  | 'monoSmall'
  | 'monoLarge';

const VARIANTS: Record<TextVariant, TextStyle> = {
  h1: { fontFamily: fonts.display700, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  h1Large: { fontFamily: fonts.display700, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.body600, fontSize: 15, lineHeight: 20 },
  title: { fontFamily: fonts.body600, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.body400, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: fonts.body600, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.body400, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.body600, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.body400, fontSize: 12, lineHeight: 16 },
  captionStrong: { fontFamily: fonts.body600, fontSize: 12, lineHeight: 16 },
  tiny: { fontFamily: fonts.body400, fontSize: 11, lineHeight: 14 },
  tinyStrong: { fontFamily: fonts.body600, fontSize: 11, lineHeight: 14 },
  mono: { fontFamily: fonts.mono600, fontSize: 14, lineHeight: 20 },
  monoSmall: { fontFamily: fonts.mono500, fontSize: 12, lineHeight: 16 },
  monoLarge: { fontFamily: fonts.mono600, fontSize: 18, lineHeight: 24 },
};

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
}

/** All text in the app. Headings (h1, h1Large, h2) are announced as headers. */
export function AppText({ variant = 'body', color = colors.ink, align, style, accessibilityRole, ...rest }: AppTextProps) {
  const isHeading = variant === 'h1' || variant === 'h1Large' || variant === 'h2';
  return (
    <Text
      {...rest}
      accessibilityRole={accessibilityRole ?? (isHeading ? 'header' : undefined)}
      style={[VARIANTS[variant], { color }, align ? { textAlign: align } : null, style]}
    />
  );
}
