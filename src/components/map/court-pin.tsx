import { Users } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import type { Court } from '@/data/types';
import { brand, surfaces } from '@/theme';
import { spring } from '@/theme/motion';

/**
 * Price-tag style map pin (the Airbnb pattern): readable at a glance, shows live
 * activity, and pops when selected.
 */
export function CourtPin({ court, selected, animated = true }: { court: Court; selected: boolean; animated?: boolean }) {
  const s = useSharedValue(1);
  useEffect(() => {
    if (!animated) return;
    s.set(selected
      ? withSequence(withSpring(1.22, spring.snappy), withSpring(1.12, spring.bouncy))
      : withSpring(1, spring.smooth));
  }, [selected, s, animated]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));

  const bg = selected ? brand.ink : '#FFFFFF';
  const fg = selected ? '#FFFFFF' : brand.ink;

  return (
    <Animated.View style={[styles.wrap, style]}>
      <View style={[styles.pill, { backgroundColor: bg }]}>
        <View style={[styles.dot, { backgroundColor: surfaces[court.surface] }]} />
        <Users size={12} color={selected ? brand.ball : '#5E6662'} strokeWidth={2.6} />
        <Text variant="footnote" color={fg} style={{ fontWeight: '800', fontSize: 13 }}>
          {court.playersNow}
        </Text>
      </View>
      <View style={[styles.tail, { borderTopColor: bg }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', transformOrigin: 'bottom' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    height: 30,
    borderRadius: 15,
    boxShadow: '0 4px 12px rgba(0,0,0,0.22)',
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  tail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
});
