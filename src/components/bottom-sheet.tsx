import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { elevation, radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

type Props = {
  /** Snap positions as distance from the top of the container, smallest (most open) first. */
  snaps: number[];
  index: number;
  onIndexChange: (i: number) => void;
  /** Shared top offset, so the parent can animate other things in step with the sheet. */
  position: SharedValue<number>;
  header: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Multi-detent bottom sheet built directly on Gesture Handler + Reanimated.
 *
 *  - 1:1 finger tracking on the UI thread, with rubber-banding past the ends
 *  - release velocity is projected forward to pick the detent, like UIKit sheets
 *  - spring settles carry the finger's velocity, so a flick feels continuous
 *  - a soft haptic marks each detent
 *  - the body only scrolls once the sheet is fully open
 */
export function BottomSheet({ snaps, index, onIndexChange, position, header, children, style }: Props) {
  const { colors } = useTheme();
  const start = useSharedValue(0);
  const current = useSharedValue(index);
  const bodyDrags = useDerivedValue(() => current.get() !== 0);

  useEffect(() => {
    current.set(index);
    position.set(withSpring(snaps[index], spring.smooth));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, snaps.join(',')]);

  const commit = (i: number) => {
    haptic('snap');
    onIndexChange(i);
  };

  const onBegin = () => {
    'worklet';
    start.set(position.get());
  };
  const onUpdate = (e: { translationY: number }) => {
    'worklet';
    const min = snaps[0];
    const max = snaps[snaps.length - 1];
    let next = start.get() + e.translationY;
    // rubber band past either end
    if (next < min) next = min - Math.sqrt(min - next) * 4;
    if (next > max) next = max + Math.sqrt(next - max) * 4;
    position.set(next);
  };
  const onDeactivate = (e: { velocityY: number }) => {
    'worklet';
    const projected = position.get() + e.velocityY * 0.14;
    let best = 0;
    for (let i = 1; i < snaps.length; i++) {
      if (Math.abs(snaps[i] - projected) < Math.abs(snaps[best] - projected)) best = i;
    }
    position.set(withSpring(snaps[best], { ...spring.smooth, velocity: e.velocityY }));
    if (best !== current.get()) {
      current.set(best);
      scheduleOnRN(commit, best);
    }
  };

  const headerPan = usePanGesture({
    activeOffsetY: [-6, 6],
    failOffsetX: [-24, 24],
    onBegin,
    onUpdate,
    onDeactivate,
  });
  const bodyPan = usePanGesture({
    activeOffsetY: [-6, 6],
    failOffsetX: [-24, 24],
    enabled: bodyDrags,
    onBegin,
    onUpdate,
    onDeactivate,
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: position.get() }] }));

  return (
    <Animated.View
      style={[
        styles.sheet,
        { backgroundColor: colors.surface, borderColor: colors.border },
        elevation(3, colors.shadow),
        sheetStyle,
        style,
      ]}>
      <GestureDetector gesture={headerPan}>
        <View collapsable={false}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          </View>
          {header}
        </View>
      </GestureDetector>
      <GestureDetector gesture={bodyPan}>
        <View collapsable={false} style={{ flex: 1 }}>
          {children}
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  handleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  handle: { width: 38, height: 5, borderRadius: 3 },
});
