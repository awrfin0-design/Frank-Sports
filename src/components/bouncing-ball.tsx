import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { brand } from '@/theme';

/**
 * Looping hero animation: a ball bouncing with squash & stretch and a shadow that
 * grows as it lands — classic animation principles in ~40 lines.
 */
export function BouncingBall({ size = 72, height = 150 }: { size?: number; height?: number }) {
  const t = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1, false));
    spin.set(withRepeat(withTiming(1, { duration: 2200, easing: Easing.linear }), -1, false));
  }, [t, spin]);

  const ball = useAnimatedStyle(() => {
    // parabolic height, 0 at contact, 1 at apex
    const p = 1 - Math.pow(2 * t.get() - 1, 2);
    const nearGround = interpolate(p, [0, 0.12], [1, 0], 'clamp');
    return {
      transform: [
        { translateY: -p * height },
        { scaleX: 1 + nearGround * 0.22 - p * 0.04 },
        { scaleY: 1 - nearGround * 0.2 + p * 0.06 },
        { rotate: `${spin.get() * 360}deg` },
      ],
    };
  });

  const shadow = useAnimatedStyle(() => {
    const p = 1 - Math.pow(2 * t.get() - 1, 2);
    return { opacity: 0.45 - p * 0.3, transform: [{ scaleX: 1.1 - p * 0.55 }] };
  });

  return (
    <View style={{ height: height + size + 20, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={[styles.shadow, { width: size * 1.1 }, shadow]} />
      <Animated.View style={[{ position: 'absolute', bottom: 12, transformOrigin: 'bottom' }, ball]}>
        <Svg width={size} height={size} viewBox="-50 -50 100 100">
          <Circle r="48" fill={brand.ball} />
          <Circle r="48" fill="#FFFFFF" opacity="0.08" />
          <Path d="M-44 -18 C -18 -12, -16 20, -30 38" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" />
          <Path d="M44 18 C 18 12, 16 -20, 30 -38" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { height: 14, borderRadius: 999, backgroundColor: '#000', marginBottom: 6 },
});
