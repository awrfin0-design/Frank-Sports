import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { pressScale } from '@/theme/motion';

import { PressableScale } from './pressable-scale';

export function IconButton({
  icon: Icon,
  onPress,
  label,
  variant = 'surface',
  size = 40,
  style,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  label: string;
  variant?: 'surface' | 'glass' | 'inverse';
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const bg =
    variant === 'glass' ? 'rgba(255,255,255,0.92)' : variant === 'inverse' ? colors.inverse : colors.surface;
  const fg = variant === 'glass' ? '#0D1311' : variant === 'inverse' ? colors.inverseForeground : colors.foreground;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={label}
      scaleTo={pressScale.icon}
      hitSlop={6}
      style={[
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor: variant === 'surface' ? colors.border : 'transparent',
        },
        style,
      ]}>
      <Icon size={size * 0.48} color={fg} strokeWidth={2.4} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
});
