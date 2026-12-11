import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { StatusBar } from 'expo-status-bar';

import { haptic } from '@/lib/haptics';
import { useChrome } from '@/store/chrome';
import { brand, font } from '@/theme';

/**
 * Launch intro shown on the phone screen right after the native splash: a court
 * tilts into perspective, a ball bounces in, the wordmark flips up letter by
 * letter and a progress bar fills. Then the whole layer pushes towards the
 * camera and fades, revealing the app underneath. ~2.8 s, skipped with Reduce Motion.
 */
const LETTERS = ['R', 'A', 'L', 'L', 'Y'];
const DURATION = 2300;

export function LaunchIntro({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const court = useSharedValue(0);
  const bar = useSharedValue(0);
  const exit = useSharedValue(0);

  // Light status bar text over the dark intro; give the previous value back after.
  useEffect(() => {
    useChrome.setState({ intro: true });
    return () => useChrome.setState({ intro: false });
  }, []);

  useEffect(() => {
    if (reduce) {
      onDone();
      return;
    }
    court.set(withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
    bar.set(withDelay(350, withTiming(1, { duration: DURATION - 450, easing: Easing.inOut(Easing.cubic) })));
    const t1 = setTimeout(() => haptic('success'), DURATION);
    const finish = () => onDone();
    exit.set(
      withDelay(
        DURATION + 150,
        withTiming(1, { duration: 520, easing: Easing.in(Easing.cubic) }, (ok) => {
          if (ok) scheduleOnRN(finish);
        }),
      ),
    );
    return () => clearTimeout(t1);
  }, [reduce, court, bar, exit, onDone]);

  const layer = useAnimatedStyle(() => ({
    opacity: 1 - exit.get(),
    transform: [{ scale: 1 + exit.get() * 0.35 }],
  }));
  const courtStyle = useAnimatedStyle(() => ({
    opacity: court.get(),
    transform: [
      { perspective: 700 },
      { rotateX: `${interpolate(court.get(), [0, 1], [88, 64])}deg` },
      { translateY: interpolate(court.get(), [0, 1], [160, 0]) },
    ],
  }));
  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: bar.get() }] }));

  if (reduce) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, layer]} pointerEvents="none">
      <StatusBar style="light" />

      <Animated.View style={[styles.court, courtStyle]}>
        <View style={styles.alley} />
        <View style={styles.service} />
        <View style={styles.center} />
      </Animated.View>
      <View style={styles.net} />

      <Ball />

      <View style={styles.brand}>
        <View style={styles.word}>
          {LETTERS.map((l, i) => (
            <Letter key={i} char={l} index={i} />
          ))}
          <Letter char="." index={LETTERS.length} accent />
        </View>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, barStyle]} />
        </View>
        <Animated.Text style={[font('600'), styles.tag]}>FIND A COURT · FIND A PARTNER</Animated.Text>
      </View>
    </Animated.View>
  );
}

function Letter({ char, index, accent }: { char: string; index: number; accent?: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(380 + index * 85, withSpring(1, { damping: 11, stiffness: 140, mass: 0.8 })));
  }, [p, index]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.get() * 1.5),
    transform: [
      { perspective: 400 },
      { translateY: interpolate(p.get(), [0, 1], [26, 0]) },
      { rotateX: `${interpolate(p.get(), [0, 1], [-95, 0])}deg` },
    ],
  }));
  return (
    <Animated.Text style={[font('800'), styles.letter, accent && { color: brand.ball }, style]}>
      {char}
    </Animated.Text>
  );
}

function Ball() {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  useEffect(() => {
    x.set(withDelay(200, withTiming(1, { duration: 2100, easing: Easing.linear })));
    y.set(
      withDelay(
        200,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 300, easing: Easing.in(Easing.quad) }),
            withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }),
          ),
          4,
          false,
        ),
      ),
    );
  }, [x, y]);
  const ball = useAnimatedStyle(() => {
    const land = y.get() > 0.92 ? 1 : 0;
    return {
      transform: [
        { translateX: interpolate(x.get(), [0, 1], [-150, 150]) },
        { translateY: interpolate(y.get(), [0, 1], [-170, 0]) },
        { scaleX: 1 + land * 0.12 },
        { scaleY: 1 - land * 0.12 },
        { rotate: `${x.get() * 540}deg` },
      ],
    };
  });
  const shadow = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [0, 1], [0.25, 0.8]),
    transform: [
      { translateX: interpolate(x.get(), [0, 1], [-150, 150]) },
      { scale: interpolate(y.get(), [0, 1], [0.4, 1.1]) },
    ],
  }));
  return (
    <View style={styles.ballGround}>
      <Animated.View style={[styles.shadow, shadow]} />
      <Animated.View style={[styles.ball, ball]}>
        <View style={[styles.seam, { left: -14 }]} />
        <View style={[styles.seam, { right: -14 }]} />
      </Animated.View>
    </View>
  );
}

const LINE = 'rgba(217,242,74,0.6)';

const styles = StyleSheet.create({
  root: { backgroundColor: brand.ink, overflow: 'hidden', zIndex: 900, alignItems: 'center' },
  court: {
    position: 'absolute',
    top: 520,
    width: 300,
    height: 560,
    borderWidth: 3,
    borderColor: LINE,
    transformOrigin: 'top',
  },
  alley: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 34,
    right: 34,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: 'rgba(217,242,74,0.4)',
  },
  service: {
    position: 'absolute',
    top: 150,
    left: 34,
    right: 34,
    height: 2,
    backgroundColor: 'rgba(217,242,74,0.4)',
  },
  center: {
    position: 'absolute',
    top: 0,
    height: 150,
    left: '50%',
    width: 2,
    marginLeft: -1,
    backgroundColor: 'rgba(217,242,74,0.4)',
  },
  net: {
    position: 'absolute',
    top: 492,
    width: 330,
    height: 30,
    borderTopWidth: 3,
    borderTopColor: '#F2F4EF',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  ballGround: { position: 'absolute', top: 660, width: 0, height: 0, alignItems: 'center' },
  ball: {
    position: 'absolute',
    top: -40,
    left: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: brand.ball,
    overflow: 'hidden',
    boxShadow: '0 0 28px rgba(217,242,74,0.55)',
  },
  seam: {
    position: 'absolute',
    top: 4,
    width: 26,
    height: 32,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  shadow: {
    position: 'absolute',
    top: -6,
    left: -24,
    width: 48,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.85)',
  },
  brand: { position: 'absolute', top: 230, alignItems: 'center' },
  word: { flexDirection: 'row' },
  letter: {
    fontSize: 72,
    lineHeight: 80,
    letterSpacing: -2,
    color: '#F2F4EF',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 6 },
    textShadowRadius: 14,
  },
  track: {
    width: 170,
    height: 4,
    borderRadius: 2,
    marginTop: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  fill: { flex: 1, backgroundColor: brand.ball, transformOrigin: 'left' },
  tag: { marginTop: 14, fontSize: 11, letterSpacing: 2.5, color: '#7D8680' },
});
