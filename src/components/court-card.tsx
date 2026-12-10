import { Heart, Lightbulb, Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CourtArt } from '@/components/court-art';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import type { Court } from '@/data/types';
import { haptic } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';
import { pressScale, spring } from '@/theme/motion';

export function CourtCard({ court, onPress }: { court: Court; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} scaleTo={pressScale.card} feedback="none" accessibilityLabel={court.name}>
      <View style={styles.artWrap}>
        <CourtArt surface={court.surface} style={StyleSheet.absoluteFill} />
        <View style={styles.badges}>
          <Badge label={court.free ? 'Free' : 'Members'} />
          {court.lights ? <Badge label="Lit" icon /> : null}
        </View>
        <View style={styles.heart}>
          <HeartButton />
        </View>
      </View>
      <View style={styles.meta}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {court.name}
          </Text>
          <Text variant="subhead" color="muted" numberOfLines={1}>
            {court.neighborhood} · {court.distanceKm.toFixed(1)} km · {court.courts} courts
          </Text>
        </View>
        <RatingText value={court.rating} />
      </View>
      <LiveRow count={court.playersNow} />
    </PressableScale>
  );
}

export function RatingText({ value }: { value: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rating}>
      <Star size={13} color={colors.foreground} fill={colors.foreground} strokeWidth={0} />
      <Text variant="subhead" style={{ fontWeight: '700' }}>
        {value.toFixed(1)}
      </Text>
    </View>
  );
}

function Badge({ label, icon }: { label: string; icon?: boolean }) {
  return (
    <View style={styles.badge}>
      {icon ? <Lightbulb size={11} color="#0D1311" strokeWidth={2.6} /> : null}
      <Text variant="caption" color="#0D1311">
        {label}
      </Text>
    </View>
  );
}

export function LiveRow({ count }: { count: number }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false));
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 1 - pulse.get(), transform: [{ scale: 1 + pulse.get() * 1.6 }] }));
  const { colors } = useTheme();
  return (
    <View style={styles.live}>
      <View style={styles.liveDotWrap}>
        <Animated.View style={[styles.liveRing, { backgroundColor: colors.success }, ring]} />
        <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
      </View>
      <Text variant="footnote" color="muted">
        <Text variant="footnote" style={{ fontWeight: '700' }}>
          {count} playing
        </Text>{' '}
        right now
      </Text>
    </View>
  );
}

/** Favourite toggle: a squash-and-burst pop with a haptic, the Airbnb heart. */
export function HeartButton({ size = 18 }: { size?: number }) {
  const [on, setOn] = useState(false);
  const s = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <PressableScale
      scaleTo={0.8}
      feedback="none"
      hitSlop={10}
      accessibilityLabel={on ? 'Remove from saved' : 'Save'}
      onPress={() => {
        setOn((v) => !v);
        haptic(on ? 'tap' : 'success');
        s.set(withSequence(withSpring(on ? 0.8 : 1.35, spring.snappy), withSpring(1, spring.bouncy)));
      }}
      style={styles.heartBtn}>
      <Animated.View style={style}>
        <Heart size={size} color={on ? '#FF4E6A' : '#FFFFFF'} fill={on ? '#FF4E6A' : 'rgba(0,0,0,0.25)'} strokeWidth={2.2} />
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  artWrap: { height: 168, borderRadius: radius.xl, overflow: 'hidden' },
  badges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 9,
    height: 24,
    borderRadius: 12,
  },
  heart: { position: 'absolute', top: 6, right: 6 },
  heartBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 12, gap: 12 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  liveDotWrap: { width: 10, height: 10, alignItems: 'center', justifyContent: 'center' },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveRing: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
});
