import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { brand } from '@/theme';

const COLORS = [brand.ball, brand.hard, brand.clay, brand.coral, '#FFFFFF', brand.sky];

/** Deterministic pseudo-random in [0,1): keeps render pure, still varies per burst. */
const rand = (i: number, k: number, seed: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233 + seed * 37.719) * 43758.5453;
  return x - Math.floor(x);
};

function makePieces(count: number, seed: number): Piece[] {
  return Array.from({ length: count }).map((_, i) => {
    const angle = (Math.PI * 2 * i) / count + rand(i, 1, seed) * 0.4;
    const speed = 260 + rand(i, 2, seed) * 260;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 380,
      spin: (rand(i, 3, seed) - 0.5) * 900,
      color: COLORS[i % COLORS.length],
      w: 6 + rand(i, 4, seed) * 6,
      h: 10 + rand(i, 5, seed) * 8,
      round: rand(i, 6, seed) > 0.7,
    };
  });
}

type Piece = { vx: number; vy: number; spin: number; color: string; w: number; h: number; round: boolean };

/**
 * One-shot confetti burst. A single shared clock drives every piece through a
 * simple ballistic curve (velocity + gravity), so 40 pieces cost one animation.
 */
export function Confetti({ count = 40, play, originY = 0.35 }: { count?: number; play: number; originY?: number }) {
  const t = useSharedValue(0);

  const pieces = useMemo<Piece[]>(() => makePieces(count, play), [count, play]);

  useEffect(() => {
    if (!play) return;
    t.set(0);
    t.set(withDelay(60, withTiming(1, { duration: 1700, easing: Easing.linear })));
  }, [play, t]);

  if (!play) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: `${originY * 100}%` as const, alignItems: 'center' }]}>
      {pieces.map((p, i) => (
        <ConfettiPiece key={i} piece={p} t={t} />
      ))}
    </View>
  );
}

function ConfettiPiece({ piece, t }: { piece: Piece; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const s = t.get() * 1.7; // seconds
    const x = piece.vx * s * 0.6;
    const y = piece.vy * s + 0.5 * 900 * s * s;
    return {
      opacity: t.get() === 0 ? 0 : t.get() > 0.8 ? (1 - t.get()) / 0.2 : 1,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${piece.spin * s}deg` },
        { rotateX: `${piece.spin * s * 0.6}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: piece.w,
          height: piece.round ? piece.w : piece.h,
          borderRadius: piece.round ? piece.w : 2,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}
