// Design tokens, taken from the HydroTrack app design (apps/mobile-app-design).

export const colors = {
  ocean: '#075985',
  oceanDark: '#0C4A6E',
  sky: '#0284C7',
  aqua: '#06B6D4',
  aquaText: '#0E7490',

  bg: '#F5F9FC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  hairline: '#EEF2F6',
  fieldBorder: '#CBD5E1',
  track: '#E6EFF7',

  ink: '#0F172A',
  inkBody: '#334155',
  inkMuted: '#475569',
  placeholder: '#64748B',
  switchOff: '#64748B',

  tint: '#E0F2FE',
  tintInk: '#003350',
  tintSoft: '#F0F9FF',
  tintBorder: '#BAE6FD',

  green: '#16A34A',
  greenText: '#15803D',
  greenBg: '#DCFCE7',
  greenInk: '#14532D',
  greenBorder: '#BBF7D0',

  amber: '#D97706',
  amberText: '#B45309',
  amberBg: '#FEF3C7',
  amberInk: '#78350F',
  amberBorder: '#FCD34D',

  red: '#DC2626',
  redText: '#B91C1C',
  redDeep: '#991B1B',
  redBg: '#FEE2E2',
  redInk: '#7F1D1D',
  redBorder: '#FECACA',

  purple: '#7C3AED',
  purpleText: '#6D28D9',
  purpleBg: '#EDE9FE',
  purpleInk: '#5B21B6',

  // The water tank on Home
  tankEmpty: '#082F49',
  tankWater: '#0369A1',
  tankDeep: '#075985',
  tankCrest: '#0EA5E9',
  tankLine: '#7DD3FC',
  onBlue: '#E0F2FE',

  // Phone notifications explainer
  night: '#0F2A44',
} as const;

// Each weight is its own font family in React Native. Never set fontWeight with these.
export const fonts = {
  display700: 'WixMadeforDisplay_700Bold',
  display800: 'WixMadeforDisplay_800ExtraBold',
  body400: 'RadioCanadaBig_400Regular',
  body500: 'RadioCanadaBig_500Medium',
  body600: 'RadioCanadaBig_600SemiBold',
  body700: 'RadioCanadaBig_700Bold',
  mono500: 'SplineSansMono_500Medium',
  mono600: 'SplineSansMono_600SemiBold',
} as const;

export const radius = { card: 16, field: 12, button: 16, small: 10, pill: 999 } as const;
export const space = { screen: 20, gap: 12 } as const;

/** Smallest touch target, in points. */
export const TOUCH = 44;

export type StateColour = 'green' | 'amber' | 'red';

/** Light background, dark text and a dot colour for each budget state. Matches the tap lights. */
export const stateStyle: Record<StateColour, { bg: string; ink: string; dot: string; border: string }> = {
  green: { bg: colors.greenBg, ink: colors.greenInk, dot: colors.green, border: colors.greenBorder },
  amber: { bg: colors.amberBg, ink: colors.amberInk, dot: colors.amber, border: colors.amberBorder },
  red: { bg: colors.redBg, ink: colors.redInk, dot: colors.red, border: colors.redBorder },
};
