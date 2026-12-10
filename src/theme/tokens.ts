import { Platform, type TextStyle } from 'react-native';

/**
 * Rally design tokens.
 *
 * Mirrors a Tailwind / shadcn token setup (background, foreground, card, muted,
 * accent, border…) so the same names can be shared with the web app.
 */

const palette = {
  ink: '#0D1311',
  ink2: '#1A211E',
  chalk: '#F7F7F2',
  white: '#FFFFFF',
  ball: '#D9F24A', // optic-yellow, the brand accent
  ballDeep: '#B8D12C',
  hard: '#3D6BE0', // hard court blue
  clay: '#D7683A', // clay orange
  grass: '#4D9A54', // grass green
  coral: '#FF5A4E',
  amber: '#F5B83D',
  sky: '#5AB8FF',
};

export type ColorTokens = {
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  foreground: string;
  muted: string;
  subtle: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentForeground: string;
  inverse: string;
  inverseForeground: string;
  danger: string;
  success: string;
  warning: string;
  overlay: string;
  shadow: string;
  mapWater: string;
  mapLand: string;
  mapPark: string;
  mapRoad: string;
};

export const lightColors: ColorTokens = {
  background: palette.chalk,
  surface: palette.white,
  surfaceRaised: palette.white,
  surfaceSunken: '#EDEDE6',
  foreground: palette.ink,
  muted: '#5E6662',
  subtle: '#9AA19D',
  border: 'rgba(13,19,17,0.08)',
  borderStrong: 'rgba(13,19,17,0.16)',
  accent: palette.ball,
  accentForeground: palette.ink,
  inverse: palette.ink,
  inverseForeground: palette.chalk,
  danger: palette.coral,
  success: '#2FA463',
  warning: palette.amber,
  overlay: 'rgba(13,19,17,0.45)',
  shadow: '#0D1311',
  mapWater: '#BFD9EE',
  mapLand: '#EFEEE6',
  mapPark: '#D5E8C8',
  mapRoad: '#FFFFFF',
};

export const darkColors: ColorTokens = {
  background: '#0A0E0C',
  surface: '#131916',
  surfaceRaised: '#1A211E',
  surfaceSunken: '#070A09',
  foreground: '#F2F4EF',
  muted: '#A3ABA6',
  subtle: '#6B746F',
  border: 'rgba(255,255,255,0.07)',
  borderStrong: 'rgba(255,255,255,0.14)',
  accent: palette.ball,
  accentForeground: palette.ink,
  inverse: palette.chalk,
  inverseForeground: palette.ink,
  danger: '#FF6B60',
  success: '#43C67B',
  warning: palette.amber,
  overlay: 'rgba(0,0,0,0.6)',
  shadow: '#000000',
  mapWater: '#0F2233',
  mapLand: '#141A17',
  mapPark: '#16271B',
  mapRoad: '#222B27',
};

export const surfaces = {
  hard: palette.hard,
  clay: palette.clay,
  grass: palette.grass,
} as const;

export const brand = palette;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 28,
  pill: 999,
} as const;

/**
 * Inter is loaded natively via expo-font; on web it comes from Google Fonts
 * and is selected by weight, so we map families per platform.
 */
type Weight = '400' | '500' | '600' | '700' | '800';
const nativeFamily: Record<Weight, string> = {
  '400': 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
  '800': 'Inter_800ExtraBold',
};

export function font(weight: Weight): TextStyle {
  if (Platform.OS === 'web') {
    return { fontFamily: 'Inter, system-ui, -apple-system, sans-serif', fontWeight: weight };
  }
  return { fontFamily: nativeFamily[weight] };
}

export const type = {
  display: { ...font('800'), fontSize: 34, lineHeight: 38, letterSpacing: -1.1 },
  title1: { ...font('800'), fontSize: 28, lineHeight: 32, letterSpacing: -0.8 },
  title2: { ...font('700'), fontSize: 22, lineHeight: 27, letterSpacing: -0.5 },
  title3: { ...font('700'), fontSize: 18, lineHeight: 23, letterSpacing: -0.3 },
  body: { ...font('400'), fontSize: 16, lineHeight: 22, letterSpacing: -0.15 },
  bodyStrong: { ...font('600'), fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
  callout: { ...font('500'), fontSize: 15, lineHeight: 20, letterSpacing: -0.15 },
  subhead: { ...font('500'), fontSize: 14, lineHeight: 19, letterSpacing: -0.1 },
  footnote: { ...font('500'), fontSize: 13, lineHeight: 17, letterSpacing: -0.05 },
  caption: { ...font('600'), fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

export function elevation(level: 1 | 2 | 3, shadowColor: string) {
  const map = {
    1: { opacity: 0.06, radius: 8, y: 2, android: 2 },
    2: { opacity: 0.1, radius: 18, y: 8, android: 6 },
    3: { opacity: 0.18, radius: 30, y: 16, android: 12 },
  }[level];
  return Platform.select({
    web: { boxShadow: `0 ${map.y}px ${map.radius}px rgba(0,0,0,${map.opacity})` },
    default: {
      shadowColor,
      shadowOpacity: map.opacity,
      shadowRadius: map.radius,
      shadowOffset: { width: 0, height: map.y },
      elevation: map.android,
    },
  });
}
