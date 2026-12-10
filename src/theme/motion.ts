import { Easing, ReduceMotion, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

/**
 * Motion tokens. Every animation in the app pulls from here so the whole product
 * shares one physical "feel" — the same way it shares one colour palette.
 *
 *  - snappy:  UI feedback (press, toggle). Fast, no visible overshoot.
 *  - smooth:  Layout & sheet movement. Settles quickly with a hint of weight.
 *  - bouncy:  Moments of delight (match confirmed, chip selected). Visible overshoot.
 *  - gentle:  Large surfaces & cross-fades.
 *
 * ReduceMotion.System means every spring respects the OS "Reduce Motion" setting.
 */
export const spring = {
  snappy: { damping: 26, stiffness: 420, mass: 0.7, reduceMotion: ReduceMotion.System },
  smooth: { damping: 28, stiffness: 260, mass: 0.9, reduceMotion: ReduceMotion.System },
  bouncy: { damping: 12, stiffness: 220, mass: 0.8, reduceMotion: ReduceMotion.System },
  gentle: { damping: 30, stiffness: 140, mass: 1, reduceMotion: ReduceMotion.System },
} satisfies Record<string, WithSpringConfig>;

export const timing = {
  fast: { duration: 160, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System },
  base: { duration: 260, easing: Easing.bezier(0.2, 0.8, 0.2, 1), reduceMotion: ReduceMotion.System },
  slow: { duration: 480, easing: Easing.bezier(0.2, 0.8, 0.2, 1), reduceMotion: ReduceMotion.System },
} satisfies Record<string, WithTimingConfig>;

/** Scale a pressed element shrinks to. Bigger surfaces shrink less. */
export const pressScale = {
  button: 0.96,
  card: 0.975,
  icon: 0.88,
} as const;

/** Stagger between list items entering, in ms. */
export const stagger = 45;
