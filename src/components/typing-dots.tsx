import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export function TypingDots() {
  const { colors } = useTheme();
  return (
    <View style={[styles.bubble, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} delay={i * 140} color={colors.muted} />
      ))}
    </View>
  );
}

function Dot({ delay, color }: { delay: number; color: string }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 240 }),
        ),
        -1,
      ),
    ));
  }, [v, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -v.get() * 5 }], opacity: 0.45 + v.get() * 0.55 }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  bubble: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
