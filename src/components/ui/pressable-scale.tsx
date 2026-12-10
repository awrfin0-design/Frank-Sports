import { type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { pressScale, spring } from '@/theme/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How far the element shrinks while held. */
  scaleTo?: number;
  /** Haptic fired on press-in (feels more immediate than on release). */
  feedback?: 'tap' | 'select' | 'none';
  /** Dim slightly while pressed — useful on flat surfaces. */
  dim?: boolean;
};

/**
 * The base press interaction for the whole app: a spring-driven shrink on touch
 * down, a light haptic, and a springy release. Runs entirely on the UI thread.
 */
export function PressableScale({
  children,
  style,
  scaleTo = pressScale.button,
  feedback = 'tap',
  dim = false,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: Props) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - scaleTo) * pressed.get() }],
    opacity: dim ? 1 - pressed.get() * 0.15 : 1,
  }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      accessibilityRole={rest.accessibilityRole ?? 'button'}
      onPressIn={(e) => {
        pressed.set(withSpring(1, spring.snappy));
        if (feedback !== 'none') haptic(feedback);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.set(withSpring(0, spring.bouncy));
        onPressOut?.(e);
      }}
      style={[style, animatedStyle, disabled && { opacity: 0.45 }]}>
      {children}
    </AnimatedPressable>
  );
}
