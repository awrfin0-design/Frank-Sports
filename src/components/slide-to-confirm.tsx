import { ChevronsRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/text';
import { haptic } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

const KNOB = 56;
const PAD = 4;

/**
 * Slide-to-confirm: a deliberate gesture for a commitment (sending a match
 * request), so it can't be triggered by a stray tap. Haptic detents at 25/50/75%
 * build anticipation; reaching the end lands with a heavy thud.
 */
export function SlideToConfirm({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const max = Math.max(width - KNOB - PAD * 2, 1);
  const x = useSharedValue(0);
  const lastQuarter = useSharedValue(0);
  const done = useSharedValue(false);

  const tick = () => haptic('tick');
  const finish = () => {
    haptic('thud');
    onConfirm();
  };

  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      if (done.get()) return;
      x.set(Math.min(Math.max(e.translationX, 0), max));
      const q = Math.floor((x.get() / max) * 4);
      if (q !== lastQuarter.get() && q > 0 && q < 4) {
        lastQuarter.set(q);
        scheduleOnRN(tick);
      }
    },
    onDeactivate: () => {
      'worklet';
      if (done.get()) return;
      if (x.get() > max * 0.88) {
        done.set(true);
        x.set(withSpring(max, spring.snappy));
        scheduleOnRN(finish);
      } else {
        lastQuarter.set(0);
        x.set(withSpring(0, spring.bouncy));
      }
    },
  });

  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const fill = useAnimatedStyle(() => ({ width: x.get() + KNOB + PAD }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [0, max * 0.5], [1, 0], 'clamp'),
    transform: [{ translateX: interpolate(x.get(), [0, max], [0, 30]) }],
  }));
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(x.get(), [max * 0.85, max], [0, -90], 'clamp')}deg` }],
  }));

  return (
    <View
      style={[styles.track, { backgroundColor: colors.inverse }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={() => finish()}>
      <Animated.View style={[styles.fill, { backgroundColor: colors.accent }, fill]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.labelWrap, labelStyle]} pointerEvents="none">
        <Text variant="bodyStrong" color="inverseForeground">
          {label}
        </Text>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.knob, { backgroundColor: colors.accent }, knob]}>
          <Animated.View style={chevron}>
            <ChevronsRight size={26} color={colors.accentForeground} strokeWidth={2.6} />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: KNOB + PAD * 2, borderRadius: radius.pill, padding: PAD, overflow: 'hidden', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: radius.pill, opacity: 0.35 },
  labelWrap: { alignItems: 'center', justifyContent: 'center', paddingLeft: KNOB },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, alignItems: 'center', justifyContent: 'center' },
});
