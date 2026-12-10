import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  trailing?: string;
};

/**
 * Toggle chip. Selection animates the fill colour and does a small spring "pop",
 * so a tap reads as a physical click even with haptics off.
 */
export function Chip({ label, selected, onPress, icon: Icon, size = 'md', disabled, trailing }: Props) {
  const { colors } = useTheme();
  const progress = useSharedValue(selected ? 1 : 0);
  const pop = useSharedValue(1);

  useEffect(() => {
    progress.set(withSpring(selected ? 1 : 0, spring.snappy));
    if (selected) pop.set(withSequence(withSpring(1.08, spring.snappy), withSpring(1, spring.bouncy)));
  }, [selected, progress, pop]);

  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.surface, colors.inverse]),
    borderColor: interpolateColor(progress.get(), [0, 1], [colors.borderStrong, colors.inverse]),
    transform: [{ scale: pop.get() }],
  }));

  const fg = selected ? colors.inverseForeground : colors.foreground;
  const h = size === 'sm' ? 34 : size === 'lg' ? 52 : 42;

  return (
    <PressableScale
      onPress={onPress}
      feedback="select"
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      scaleTo={0.94}>
      <Animated.View style={[styles.chip, { height: h, paddingHorizontal: size === 'sm' ? 12 : 16 }, fill]}>
        {Icon ? <Icon size={size === 'sm' ? 14 : 17} color={fg} strokeWidth={2.4} /> : null}
        <Text variant={size === 'sm' ? 'footnote' : 'callout'} color={fg} style={{ fontWeight: '600' }}>
          {label}
        </Text>
        {trailing ? (
          <Text variant="caption" color={selected ? colors.accent : colors.subtle}>
            {trailing}
          </Text>
        ) : null}
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});
