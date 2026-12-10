import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Car,
  Coffee,
  Droplets,
  Lightbulb,
  Lock,
  Navigation,
  Plus,
  Share2,
  ShowerHead,
  ShoppingBag,
  Sparkles,
  Toilet,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { CourtArt } from '@/components/court-art';
import { HeartButton, LiveRow, RatingText } from '@/components/court-card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { courtById, levelLabel, players } from '@/data/mock';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { useChrome, useLightStatusBar } from '@/store/chrome';
import { elevation, radius, surfaces, useTheme } from '@/theme';
import { stagger } from '@/theme/motion';

const HERO = 340;

const AMENITY_ICON: Record<string, LucideIcon> = {
  Floodlights: Lightbulb,
  Water: Droplets,
  Restrooms: Toilet,
  'Pro shop': ShoppingBag,
  Wall: Sparkles,
  Clubhouse: Coffee,
  Showers: ShowerHead,
  'Ball machine': Sparkles,
  Lockers: Lock,
  Café: Coffee,
  Parking: Car,
  'Racquet rental': ShoppingBag,
};

export default function CourtScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const court = courtById(id);
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const showToast = useApp((s) => s.showToast);
  const [slot, setSlot] = useState(court.nextSlots[0]);
  const regulars = players.filter((p) => p.homeCourtId === court.id || p.distanceKm < 1.3);

  useLightStatusBar(true);

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.set(e.contentOffset.y);
  });

  // Status bar flips from light to themed once the compact bar covers the hero.
  const setStatus = (overHero: boolean) => useChrome.getState().set(overHero ? true : scheme === 'dark');
  useAnimatedReaction(
    () => y.get() < HERO - 110,
    (overHero, prev) => {
      if (prev !== null && overHero !== prev) scheduleOnRN(setStatus, overHero);
    },
  );

  // Pull down: the art stretches. Scroll up: it parallaxes away at half speed.
  const heroStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: y.get() < 0 ? y.get() / 2 : -y.get() * 0.5 },
      { scale: y.get() < 0 ? 1 + -y.get() / HERO : 1 },
    ],
  }));
  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [HERO - 140, HERO - 90], [0, 1], 'clamp'),
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [HERO - 80, HERO - 40], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(y.get(), [HERO - 80, HERO - 40], [8, 0], 'clamp') }],
  }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.View style={[styles.hero, heroStyle]}>
        <CourtArt surface={court.surface} style={StyleSheet.absoluteFill} tilt={-10} />
      </Animated.View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: HERO - 28, paddingBottom: 140 + insets.bottom }}>
        <View style={[styles.body, { backgroundColor: colors.background }]}>
          <Animated.View entering={FadeInDown.delay(60).springify().damping(20)}>
            <View style={[styles.surfacePill, { backgroundColor: surfaces[court.surface] }]}>
              <Text variant="caption" color="#FFFFFF">
                {court.surface.toUpperCase()} COURT
              </Text>
            </View>
            <Text variant="title1" style={{ marginTop: 10 }}>
              {court.name}
            </Text>
            <View style={styles.metaRow}>
              <RatingText value={court.rating} />
              <Text variant="subhead" color="muted">
                {court.reviews} reviews · {court.neighborhood} · {court.distanceKm.toFixed(1)} km
              </Text>
            </View>
            <LiveRow count={court.playersNow} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(60 + stagger).springify().damping(20)} style={styles.facts}>
            <Fact value={String(court.courts)} label="Courts" />
            <Fact value={court.lights ? 'Yes' : 'No'} label="Lights" />
            <Fact value={court.free ? 'Free' : '$12/hr'} label="Cost" />
            <Fact value="7–22" label="Hours" />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(60 + stagger * 2).springify().damping(20)}>
            <SectionTitle title="Open today" />
            <View style={styles.slots}>
              {court.nextSlots.map((s) => (
                <Chip key={s} label={s} selected={slot === s} onPress={() => setSlot(s)} />
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(60 + stagger * 3).springify().damping(20)}>
            <SectionTitle title="Regulars here" action={`${regulars.length} players`} />
            <View style={{ gap: 4 }}>
              {regulars.map((p) => (
                <PressableScale
                  key={p.id}
                  onPress={() => router.push(`/player/${p.id}`)}
                  scaleTo={0.98}
                  dim
                  style={styles.regular}>
                  <Avatar player={p} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong">{p.name}</Text>
                    <Text variant="footnote" color="muted">
                      {p.level.toFixed(1)} {levelLabel(p.level)} · {p.availability}
                    </Text>
                  </View>
                  <View style={[styles.levelTag, { backgroundColor: colors.surfaceSunken }]}>
                    <Text variant="caption">{p.style === 'competitive' ? 'Sets' : 'Hits'}</Text>
                  </View>
                </PressableScale>
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(60 + stagger * 4).springify().damping(20)}>
            <SectionTitle title="About" />
            <Text variant="body" color="muted">
              {court.about}
            </Text>
            <View style={styles.amenities}>
              {court.amenities.map((a) => {
                const Icon = AMENITY_ICON[a] ?? Sparkles;
                return (
                  <View key={a} style={[styles.amenity, { borderColor: colors.border }]}>
                    <Icon size={18} color={colors.foreground} strokeWidth={2} />
                    <Text variant="subhead">{a}</Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Animated.ScrollView>

      {/* Compact bar that fades in once the hero scrolls away */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bar,
          { paddingTop: insets.top, height: insets.top + 56, backgroundColor: colors.surface, borderColor: colors.border },
          barStyle,
        ]}>
        <Animated.View style={titleStyle}>
          <Text variant="bodyStrong" numberOfLines={1} style={{ maxWidth: 220 }}>
            {court.name}
          </Text>
        </Animated.View>
      </Animated.View>

      <View style={[styles.nav, { top: insets.top + 6 }]}>
        <IconButton icon={ArrowLeft} label="Back" variant="glass" onPress={() => router.back()} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <IconButton icon={Share2} label="Share" variant="glass" onPress={() => haptic('tap')} />
          <View style={[styles.heartWrap]}>
            <HeartButton size={19} />
          </View>
        </View>
      </View>

      {/* Sticky action bar */}
      <View
        style={[
          styles.cta,
          { paddingBottom: insets.bottom + 12, backgroundColor: colors.surface, borderColor: colors.border },
          elevation(2, colors.shadow),
        ]}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{slot} today</Text>
          <Text variant="footnote" color="muted">
            {court.free ? 'Free · first come' : '$12 / hr · bookable'}
          </Text>
        </View>
        <IconButton icon={Navigation} label="Directions" onPress={() => haptic('tap')} size={48} />
        <Button
          label="Host match"
          icon={Plus}
          size="md"
          variant="primary"
          style={{ height: 48 }}
          onPress={() => {
            haptic('success');
            showToast('Match posted', `${slot} at ${court.name.split(' ')[0]}. We’ll ping players at your level.`);
          }}
        />
      </View>
    </View>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.fact, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text variant="title3">{value}</Text>
      <Text variant="caption" color="muted">
        {label}
      </Text>
    </View>
  );
}

function SectionTitle({ title, action }: { title: string; action?: string }) {
  return (
    <View style={styles.section}>
      <Text variant="title3">{title}</Text>
      {action ? (
        <Text variant="footnote" color="muted">
          {action}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { position: 'absolute', top: 0, left: 0, right: 0, height: HERO },
  body: { borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingHorizontal: 20, paddingTop: 22, gap: 8 },
  surfacePill: { alignSelf: 'flex-start', paddingHorizontal: 10, height: 22, borderRadius: 11, justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  facts: { flexDirection: 'row', gap: 8, marginTop: 14 },
  fact: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, gap: 2 },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 22, marginBottom: 12 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  regular: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  levelTag: { paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: 'center' },
  amenities: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  amenity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  nav: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  heartWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(13,19,17,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
