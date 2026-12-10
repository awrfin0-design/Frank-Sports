import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { elevation, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

type Props = {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
};

const THUMB = 34;

/**
 * Discrete slider. The thumb follows the finger 1:1 on the UI thread; every time
 * it crosses a step boundary a selection haptic ticks — like the detents on a
 * physical dial. Release springs it onto the nearest step.
 */
export function LevelSlider({ value, min = 2, max = 6, step = 0.5, onChange }: Props) {
  const { colors } = useTheme();
  const [track, setTrack] = useState(0);
  const steps = Math.round((max - min) / step);
  const usable = Math.max(track - THUMB, 1);

  const x = useSharedValue(0);
  const start = useSharedValue(0);
  const lastIndex = useSharedValue(Math.round((value - min) / step));
  const active = useSharedValue(0);

  const emit = (index: number) => {
    haptic('tick');
    onChange(min + index * step);
  };

  const settle = () => {
    'worklet';
    const idx = Math.round((x.get() / usable) * steps);
    x.set(withSpring((idx / steps) * usable, spring.snappy));
    active.set(withSpring(0, spring.smooth));
  };

  const track2step = (px: number) => {
    'worklet';
    const clamped = Math.min(Math.max(px, 0), usable);
    x.set(clamped);
    const idx = Math.round((clamped / usable) * steps);
    if (idx !== lastIndex.get()) {
      lastIndex.set(idx);
      scheduleOnRN(emit, idx);
    }
  };

  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      start.set(x.get());
      active.set(withSpring(1, spring.snappy));
    },
    onUpdate: (e) => {
      'worklet';
      track2step(start.get() + e.translationX);
    },
    onFinalize: () => {
      'worklet';
      settle();
    },
  });

  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      track2step(e.x - THUMB / 2);
      settle();
    },
  });

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { scale: 1 + active.get() * 0.15 }],
  }));
  const fillStyle = useAnimatedStyle(() => ({ width: x.get() + THUMB / 2 }));

  return (
    <GestureDetector gesture={tap}>
      <View
        style={styles.hit}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          setTrack(w);
          x.set(((value - min) / (max - min)) * Math.max(w - THUMB, 1));
        }}>
        <View style={[styles.rail, { backgroundColor: colors.surfaceSunken }]}>
          <Animated.View style={[styles.fill, { backgroundColor: colors.accent }, fillStyle]} />
        </View>
        <View style={styles.ticks} pointerEvents="none">
          {Array.from({ length: steps + 1 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.tick,
                { backgroundColor: colors.borderStrong, height: i % 2 === 0 ? 10 : 6 },
              ]}
            />
          ))}
        </View>
        {track > 0 ? (
          <GestureDetector gesture={pan}>
            <Animated.View
              style={[
                styles.thumb,
                { backgroundColor: colors.inverse, borderColor: colors.accent },
                elevation(2, colors.shadow),
                thumbStyle,
              ]}
            />
          </GestureDetector>
        ) : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  hit: { height: 64, justifyContent: 'center' },
  rail: { height: 10, borderRadius: 5, overflow: 'hidden', marginHorizontal: 0 },
  fill: { height: '100%', borderRadius: 5 },
  ticks: {
    position: 'absolute',
    left: THUMB / 2,
    right: THUMB / 2,
    bottom: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  tick: { width: 2, borderRadius: 1 },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 4,
  },
});
