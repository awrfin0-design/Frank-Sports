import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useTheme } from '@/theme';

/**
 * iOS-style large title that shrinks into a compact, centred title (with a
 * hairline) as the content scrolls under it.
 */
export function LargeTitle({ title, scrollY, right }: { title: string; scrollY: SharedValue<number>; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const large = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 40], [1, 0], 'clamp'),
    transform: [
      { translateY: interpolate(scrollY.get(), [-100, 0, 60], [20, 0, -20], 'clamp') },
      { scale: interpolate(scrollY.get(), [-100, 0], [1.12, 1], 'clamp') },
    ],
  }));
  const compact = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [30, 60], [0, 1], 'clamp') }));

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.compact,
          { paddingTop: insets.top, height: insets.top + 48, backgroundColor: colors.background, borderColor: colors.border },
          compact,
        ]}>
        <Text variant="bodyStrong">{title}</Text>
      </Animated.View>
      <View style={[styles.largeRow, { paddingTop: insets.top + 10 }]}>
        <Animated.View style={[{ transformOrigin: 'left' }, large]}>
          <Text variant="display">{title}</Text>
        </Animated.View>
        {right}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  compact: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  largeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
});
