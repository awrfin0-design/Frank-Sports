import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useScreen } from '@/hooks/use-screen';
import { haptic } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';
import { spring, timing } from '@/theme/motion';

type Props = { open: boolean; onClose: () => void; children: ReactNode };

/**
 * Modal sheet with a dimmed backdrop. Opens on a spring, follows the finger when
 * dragged down, and dismisses if pulled far or flicked — otherwise it springs
 * back. Rendered in-tree (no native Modal) so it also works inside the web
 * preview's device frame.
 */
export function ModalSheet({ open, onClose, children }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const screen = useScreen();
  const [height, setHeight] = useState(screen.height);
  const y = useSharedValue(screen.height + 100);
  const backdrop = useSharedValue(0);

  // The sheet stays mounted and simply rests off-screen when closed. That keeps
  // open/close purely an animation concern, with no mount timing to get wrong.
  useEffect(() => {
    if (open) {
      backdrop.set(withTiming(1, timing.base));
      y.set(withSpring(0, spring.smooth));
    } else {
      backdrop.set(withTiming(0, timing.base));
      y.set(withTiming(height + 100, timing.base));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    haptic('tap');
    onClose();
  };

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (e) => {
      'worklet';
      y.set(e.translationY > 0 ? e.translationY : -Math.sqrt(-e.translationY) * 3);
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 120 || e.velocityY > 900) {
        scheduleOnRN(close);
      } else {
        y.set(withSpring(0, { ...spring.smooth, velocity: e.velocityY }));
      }
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.get() * interpolate(y.get(), [0, height], [1, 0.2], 'clamp'),
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View
          onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, paddingBottom: insets.bottom + 12 },
            sheetStyle,
          ]}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          </View>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    overflow: 'hidden',
  },
  handleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  handle: { width: 38, height: 5, borderRadius: 3 },
});
