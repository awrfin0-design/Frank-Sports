import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useTheme } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: 'md' | 'lg';
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon: Icon,
  loading,
  disabled,
  style,
  full,
}: Props) {
  const { colors } = useTheme();
  const palette = {
    primary: { bg: colors.inverse, fg: colors.inverseForeground, border: 'transparent' },
    accent: { bg: colors.accent, fg: colors.accentForeground, border: 'transparent' },
    secondary: { bg: colors.surface, fg: colors.foreground, border: colors.borderStrong },
    ghost: { bg: 'transparent', fg: colors.foreground, border: 'transparent' },
  }[variant];

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={label}
      style={[
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        { backgroundColor: palette.bg, borderColor: palette.border },
        full && { alignSelf: 'stretch' },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.row}>
          {Icon ? <Icon size={size === 'lg' ? 19 : 17} color={palette.fg} strokeWidth={2.4} /> : null}
          <Text variant={size === 'lg' ? 'bodyStrong' : 'subhead'} color={palette.fg} style={{ fontWeight: '700' }}>
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  lg: { height: 56, paddingHorizontal: 24 },
  md: { height: 42, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
