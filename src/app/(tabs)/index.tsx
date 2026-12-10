import { router } from 'expo-router';
import { ChevronRight, Lightbulb, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  interpolate,
  LinearTransition,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { BottomSheet } from '@/components/bottom-sheet';
import { CourtArt } from '@/components/court-art';
import { CourtCard, RatingText } from '@/components/court-card';
import { CourtMap } from '@/components/map/court-map';
import { Avatar } from '@/components/ui/avatar';
import { Chip } from '@/components/ui/chip';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { courts as allCourts, players } from '@/data/mock';
import type { Court, Surface } from '@/data/types';
import { useScreen } from '@/hooks/use-screen';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/store/settings';
import { elevation, font, radius, useTheme } from '@/theme';
import { spring, stagger } from '@/theme/motion';

type Filter = 'free' | 'lights' | Surface;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'free', label: 'Free' },
  { id: 'lights', label: 'Lit at night' },
  { id: 'hard', label: 'Hard' },
  { id: 'clay', label: 'Clay' },
  { id: 'grass', label: 'Grass' },
];

export default function Discover() {
  const insets = useSafeAreaInsets();
  const screen = useScreen();
  const { colors } = useTheme();
  const level = useSettings((s) => s.profile.level);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filter[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetIndex, setSheetIndex] = useState(2);

  const courts = useMemo(() => {
    const surf = filters.filter((f): f is Surface => f === 'hard' || f === 'clay' || f === 'grass');
    return allCourts.filter((c) => {
      if (query && !`${c.name} ${c.neighborhood}`.toLowerCase().includes(query.toLowerCase())) return false;
      if (filters.includes('free') && !c.free) return false;
      if (filters.includes('lights') && !c.lights) return false;
      if (surf.length && !surf.includes(c.surface)) return false;
      return true;
    });
  }, [filters, query]);

  const nearbyPlayers = useMemo(
    () => [...players].sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level)),
    [level],
  );

  // Layout
  const tabBarSpace = 66 + Math.max(insets.bottom - 6, 12);
  const headerBottom = insets.top + 118;
  const snaps = useMemo(
    () => [headerBottom, Math.round(screen.height * 0.46), screen.height - tabBarSpace - 112],
    [headerBottom, screen.height, tabBarSpace],
  );

  const position = useSharedValue(snaps[2]);
  const hidden = useSharedValue(0);

  const select = (id: string | null) => {
    if (id === selectedId) return;
    if (id) haptic('select');
    setSelectedId(id);
    hidden.set(withSpring(id ? 1 : 0, spring.smooth));
    if (id && sheetIndex !== 2) setSheetIndex(2);
  };

  const toggleFilter = (f: Filter) =>
    setFilters((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  // The map dims as the sheet covers it; the header gets a solid backing when the sheet is fully up.
  const scrim = useAnimatedStyle(() => ({
    opacity: interpolate(position.get(), [snaps[0], snaps[1]], [0.35, 0], 'clamp'),
  }));
  const headerBacking = useAnimatedStyle(() => ({
    opacity: interpolate(position.get(), [snaps[0] + 40, snaps[0]], [0, 1], 'clamp'),
  }));
  const sheetWrap = useAnimatedStyle(() => ({ transform: [{ translateY: hidden.get() * 260 }] }));

  const selected = courts.find((c) => c.id === selectedId) ?? null;
  const livePlayers = courts.reduce((n, c) => n + c.playersNow, 0);

  return (
    <View style={styles.root}>
      <CourtMap
        courts={courts}
        selectedId={selectedId}
        onSelect={select}
        topInset={headerBottom}
        bottomInset={tabBarSpace + 150}
      />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, scrim]} />

      {/* Header: search + filters */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }, headerBacking]}
        />
        <View style={styles.searchRow}>
          <View style={[styles.search, { backgroundColor: colors.surface }, elevation(2, colors.shadow)]}>
            <Search size={19} color={colors.foreground} strokeWidth={2.4} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search courts or neighbourhoods"
              placeholderTextColor={colors.subtle}
              style={[font('500'), styles.input, { color: colors.foreground }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
              returnKeyType="search"
            />
            {query ? (
              <PressableScale onPress={() => setQuery('')} scaleTo={0.8} accessibilityLabel="Clear search">
                <X size={18} color={colors.muted} />
              </PressableScale>
            ) : null}
          </View>
          <PressableScale
            accessibilityLabel="Filters"
            scaleTo={0.88}
            style={[styles.filterBtn, { backgroundColor: colors.surface }, elevation(2, colors.shadow)]}>
            <SlidersHorizontal size={19} color={colors.foreground} strokeWidth={2.4} />
            {filters.length ? (
              <Animated.View entering={FadeIn} style={[styles.filterCount, { backgroundColor: colors.inverse }]}>
                <Text variant="caption" color="inverseForeground" style={{ fontSize: 10 }}>
                  {filters.length}
                </Text>
              </Animated.View>
            ) : null}
          </PressableScale>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={{ marginHorizontal: -16 }}>
          {FILTERS.map((f) => (
            <Chip
              key={f.id}
              size="sm"
              label={f.label}
              icon={f.id === 'lights' ? Lightbulb : undefined}
              selected={filters.includes(f.id)}
              onPress={() => toggleFilter(f.id)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Sheet */}
      <Animated.View style={[StyleSheet.absoluteFill, sheetWrap]} pointerEvents="box-none">
        <BottomSheet
          snaps={snaps}
          index={sheetIndex}
          onIndexChange={setSheetIndex}
          position={position}
          header={
            <View style={styles.sheetHeader}>
              <Animated.View key={courts.length} entering={FadeIn.duration(200)}>
                <Text variant="title3" align="center">
                  {courts.length === 0 ? 'No courts match' : `${courts.length} courts nearby`}
                </Text>
              </Animated.View>
              <Text variant="footnote" color="muted" align="center" style={{ marginTop: 2 }}>
                {livePlayers} people on court right now
              </Text>
            </View>
          }>
          <ScrollView
            scrollEnabled={sheetIndex === 0}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: snaps[0] + tabBarSpace + 24 }}>
            <View style={styles.sectionHead}>
              <Text variant="bodyStrong">Players at your level</Text>
              <Text variant="footnote" color="muted">
                NTRP {level.toFixed(1)}
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playersRow}>
              {nearbyPlayers.map((p, i) => (
                <Animated.View key={p.id} entering={FadeInDown.delay(i * stagger).springify().damping(20)}>
                  <PressableScale
                    onPress={() => router.push(`/player/${p.id}`)}
                    scaleTo={0.94}
                    style={[styles.playerCard, { backgroundColor: colors.surfaceSunken }]}>
                    <Avatar player={p} size={56} />
                    <Text variant="subhead" style={{ fontWeight: '700', marginTop: 8 }} numberOfLines={1}>
                      {p.name.split(' ')[0]}
                    </Text>
                    <Text variant="caption" color="muted">
                      {p.level.toFixed(1)} · {p.distanceKm} km
                    </Text>
                  </PressableScale>
                </Animated.View>
              ))}
            </ScrollView>

            <View style={[styles.sectionHead, { marginTop: 8 }]}>
              <Text variant="bodyStrong">Courts</Text>
            </View>
            <View style={{ paddingHorizontal: 20, gap: 26 }}>
              {courts.map((c, i) => (
                <Animated.View
                  key={c.id}
                  entering={FadeInDown.delay(i * stagger).springify().damping(22)}
                  exiting={FadeOut.duration(150)}
                  layout={LinearTransition.springify().damping(24).stiffness(220)}>
                  <CourtCard court={c} onPress={() => router.push(`/court/${c.id}`)} />
                </Animated.View>
              ))}
              {courts.length === 0 ? (
                <Animated.View entering={FadeIn} style={{ alignItems: 'center', paddingVertical: 40, gap: 6 }}>
                  <Text variant="bodyStrong">Nothing here yet</Text>
                  <Text variant="subhead" color="muted" align="center">
                    Try removing a filter or searching another neighbourhood.
                  </Text>
                </Animated.View>
              ) : null}
            </View>
          </ScrollView>
        </BottomSheet>
      </Animated.View>

      {/* Selected-pin preview card */}
      {selected ? (
        <PreviewCard
          key="preview"
          court={selected}
          bottom={tabBarSpace + 12}
          onDismiss={() => select(null)}
          onStep={(dir) => {
            const i = courts.findIndex((c) => c.id === selected.id);
            const next = courts[(i + dir + courts.length) % courts.length];
            select(next.id);
          }}
        />
      ) : null}
    </View>
  );
}

function PreviewCard({
  court,
  bottom,
  onDismiss,
  onStep,
}: {
  court: Court;
  bottom: number;
  onDismiss: () => void;
  onStep: (dir: 1 | -1) => void;
}) {
  const { colors } = useTheme();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  // Swipe sideways to step through courts, swipe down to dismiss.
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      tx.set(e.translationX);
      ty.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 70 || e.velocityY > 800) {
        scheduleOnRN(onDismiss);
      } else if (Math.abs(e.translationX) > 70 || Math.abs(e.velocityX) > 700) {
        scheduleOnRN(onStep, e.translationX < 0 ? 1 : -1);
      }
      tx.set(withSpring(0, spring.smooth));
      ty.set(withSpring(0, spring.smooth));
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      { rotate: `${tx.get() / 40}deg` },
    ],
  }));

  return (
    <Animated.View
      entering={SlideInDown.springify().damping(22).stiffness(240)}
      exiting={SlideOutDown.duration(200)}
      style={[styles.previewWrap, { bottom }]}>
      <GestureDetector gesture={pan}>
        <Animated.View style={style}>
          <PressableScale
            onPress={() => router.push(`/court/${court.id}`)}
            feedback="tap"
            scaleTo={0.97}
            style={[styles.preview, { backgroundColor: colors.surface }, elevation(3, colors.shadow)]}>
            <Animated.View key={court.id} entering={FadeIn.duration(220)} style={styles.previewInner}>
              <View style={styles.previewArt}>
                <CourtArt surface={court.surface} style={StyleSheet.absoluteFill} ball={false} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {court.name}
                </Text>
                <Text variant="footnote" color="muted" numberOfLines={1}>
                  {court.neighborhood} · {court.distanceKm.toFixed(1)} km
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
                  <RatingText value={court.rating} />
                  <Text variant="footnote" color="muted">
                    Next: <Text variant="footnote" style={{ fontWeight: '700' }}>{court.nextSlots[0]}</Text>
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.subtle} />
            </Animated.View>
          </PressableScale>
        </Animated.View>
      </GestureDetector>
      <PressableScale
        onPress={onDismiss}
        accessibilityLabel="Close preview"
        scaleTo={0.85}
        style={[styles.previewClose, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <X size={14} color={colors.foreground} strokeWidth={2.8} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingBottom: 10, zIndex: 5 },
  searchRow: { flexDirection: 'row', gap: 10 },
  search: {
    flex: 1,
    height: 52,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
  },
  input: { flex: 1, fontSize: 15, height: '100%' },
  filterBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  filterCount: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { gap: 8, paddingHorizontal: 16, paddingTop: 10 },
  sheetHeader: { paddingBottom: 14, paddingHorizontal: 20 },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 20,
    marginBottom: 12,
    marginTop: 6,
  },
  playersRow: { paddingHorizontal: 20, gap: 10, paddingBottom: 18 },
  playerCard: { width: 104, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 8, borderRadius: radius.lg },
  previewWrap: { position: 'absolute', left: 16, right: 16 },
  preview: { borderRadius: radius.xl, padding: 10 },
  previewInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  previewArt: { width: 84, height: 84, borderRadius: radius.lg, overflow: 'hidden' },
  previewClose: {
    position: 'absolute',
    top: -10,
    right: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
