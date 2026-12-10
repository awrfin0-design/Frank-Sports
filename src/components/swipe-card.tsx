import { Check, X } from 'lucide-react-native';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/text';
import { haptic } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

const THRESHOLD = 110;

/**
 * Swipe right to accept, left to decline. Colour and icon reveal underneath as
 * you drag; crossing the threshold "arms" the action with a haptic and the icon
 * pops, so you know letting go will commit.
 */
export function SwipeCard({
  children,
  onAccept,
  onDecline,
}: {
  children: ReactNode;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const { colors } = useTheme();
  const x = useSharedValue(0);
  const armed = useSharedValue(0);

  const arm = () => haptic('select');
  const accept = () => {
    haptic('success');
    onAccept();
  };
  const decline = () => {
    haptic('warning');
    onDecline();
  };

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
      const a = Math.abs(e.translationX) > THRESHOLD ? Math.sign(e.translationX) : 0;
      if (a !== armed.get()) {
        armed.set(a);
        if (a !== 0) scheduleOnRN(arm);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const fling = Math.abs(e.velocityX) > 900 ? Math.sign(e.velocityX) : 0;
      const dir = armed.get() || fling;
      if (dir > 0) {
        x.set(withTiming(500, { duration: 220 }));
        scheduleOnRN(accept);
      } else if (dir < 0) {
        x.set(withTiming(-500, { duration: 220 }));
        scheduleOnRN(decline);
      } else {
        x.set(withSpring(0, spring.bouncy));
      }
      armed.set(0);
    },
  });

  const card = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: `${x.get() / 60}deg` }],
  }));
  const acceptBg = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, 40], [0, 1], 'clamp') }));
  const declineBg = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-40, 0], [1, 0], 'clamp') }));
  const acceptIcon = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(x.get(), [0, THRESHOLD, THRESHOLD + 1], [0.6, 1, 1.25], 'clamp') }],
  }));
  const declineIcon = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(x.get(), [-THRESHOLD - 1, -THRESHOLD, 0], [1.25, 1, 0.6], 'clamp') }],
  }));

  return (
    <View>
      <Animated.View style={[styles.under, { backgroundColor: colors.success }, acceptBg]}>
        <Animated.View style={[styles.underRow, acceptIcon]}>
          <Check size={22} color="#FFFFFF" strokeWidth={3} />
          <Text variant="bodyStrong" color="#FFFFFF">
            Accept
          </Text>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.under, { backgroundColor: colors.danger, alignItems: 'flex-end' }, declineBg]}>
        <Animated.View style={[styles.underRow, declineIcon]}>
          <Text variant="bodyStrong" color="#FFFFFF">
            Decline
          </Text>
          <X size={22} color="#FFFFFF" strokeWidth={3} />
        </Animated.View>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={card}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  under: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xl,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  underRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
