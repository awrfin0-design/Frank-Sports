import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CalendarCheck, Check, ChevronRight, MessageCircle, MoreHorizontal, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confetti } from '@/components/confetti';
import { CourtArt } from '@/components/court-art';
import { MatchRing } from '@/components/match-ring';
import { ModalSheet } from '@/components/modal-sheet';
import { SlideToConfirm } from '@/components/slide-to-confirm';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { courtById, courts, levelLabel, playerById } from '@/data/mock';
import type { Match, Player } from '@/data/types';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { useLightStatusBar } from '@/store/chrome';
import { useSettings } from '@/store/settings';
import { elevation, font, radius, useTheme } from '@/theme';
import { stagger } from '@/theme/motion';

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const player = playerById(id);
  const home = courtById(player.homeCourtId);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const myLevel = useSettings((s) => s.profile.level);
  const conversationFor = useApp((s) => s.conversationFor);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestKey, setRequestKey] = useState(0);

  useLightStatusBar(true);

  const compat = Math.round(Math.max(62, 98 - Math.abs(player.level - myLevel) * 18 - player.distanceKm * 2));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}>
        <LinearGradient
          colors={[player.hue[1], player.hue[0], colors.background]}
          locations={[0, 0.55, 1]}
          style={[styles.hero, { paddingTop: insets.top + 64 }]}>
          <Animated.View entering={ZoomIn.springify().damping(14)}>
            <Avatar player={player} size={112} ring />
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(80).springify().damping(20)} style={{ alignItems: 'center' }}>
            <Text style={[font('800'), styles.name]}>{player.name}</Text>
            <View style={styles.verified}>
              <ShieldCheck size={14} color="#FFFFFF" strokeWidth={2.4} />
              <Text variant="footnote" color="#FFFFFF" style={{ fontWeight: '600' }}>
                Verified · {player.distanceKm} km away
              </Text>
            </View>
          </Animated.View>
        </LinearGradient>

        <View style={{ paddingHorizontal: 20, gap: 14, marginTop: -8 }}>
          <Animated.View
            entering={FadeInDown.delay(80 + stagger).springify().damping(20)}
            style={[styles.matchCard, { backgroundColor: colors.inverse }]}>
            <MatchRing score={compat} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color="inverseForeground">
                Great match for you
              </Text>
              <Text variant="footnote" color="subtle">
                {Math.abs(player.level - myLevel) <= 0.5 ? 'Same level' : 'Close in level'} · overlapping
                availability · {player.style === 'competitive' ? 'plays sets' : 'likes casual hits'}
              </Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(80 + stagger * 2).springify().damping(20)} style={styles.stats}>
            <Stat value={player.level.toFixed(1)} label={levelLabel(player.level)} />
            <Stat value={String(player.matches)} label="Matches" />
            <Stat value={`${player.reliability}%`} label="Shows up" />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(80 + stagger * 3).springify().damping(20)}>
            <Text variant="title3" style={styles.h}>
              About
            </Text>
            <Text variant="body" color="muted">
              {player.bio}
            </Text>
            <View style={styles.tags}>
              {player.plays.map((p) => (
                <View key={p} style={[styles.tag, { backgroundColor: colors.surfaceSunken }]}>
                  <Text variant="footnote" style={{ fontWeight: '600' }}>
                    {p}
                  </Text>
                </View>
              ))}
              <View style={[styles.tag, { backgroundColor: colors.surfaceSunken }]}>
                <Text variant="footnote" style={{ fontWeight: '600' }}>
                  {player.availability}
                </Text>
              </View>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(80 + stagger * 4).springify().damping(20)}>
            <Text variant="title3" style={styles.h}>
              Home court
            </Text>
            <PressableScale
              onPress={() => router.push(`/court/${home.id}`)}
              scaleTo={0.98}
              style={[styles.homeCourt, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.homeArt}>
                <CourtArt surface={home.surface} style={StyleSheet.absoluteFill} ball={false} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{home.name}</Text>
                <Text variant="footnote" color="muted">
                  {home.neighborhood} · {home.playersNow} playing now
                </Text>
              </View>
              <ChevronRight size={18} color={colors.subtle} />
            </PressableScale>
          </Animated.View>
        </View>
      </ScrollView>

      <View style={[styles.nav, { top: insets.top + 6 }]}>
        <IconButton icon={ArrowLeft} label="Back" variant="glass" onPress={() => router.back()} />
        <IconButton icon={MoreHorizontal} label="More" variant="glass" onPress={() => haptic('tap')} />
      </View>

      <View
        style={[
          styles.cta,
          { paddingBottom: insets.bottom + 12, backgroundColor: colors.surface, borderColor: colors.border },
          elevation(2, colors.shadow),
        ]}>
        <IconButton
          icon={MessageCircle}
          label={`Message ${player.name}`}
          size={56}
          onPress={() => {
            const c = conversationFor(player.id);
            router.push(`/chat/${c.id}`);
          }}
        />
        <Button
          label="Request a match"
          icon={CalendarCheck}
          style={{ flex: 1 }}
          onPress={() => {
            setRequestKey((k) => k + 1);
            setRequestOpen(true);
          }}
        />
      </View>

      <ModalSheet open={requestOpen} onClose={() => setRequestOpen(false)}>
        <RequestFlow key={requestKey} player={player} onDone={() => setRequestOpen(false)} />
      </ModalSheet>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text variant="title2">{value}</Text>
      <Text variant="footnote" color="muted">
        {label}
      </Text>
    </View>
  );
}

const DAYS = [
  { id: 'Thu', label: 'Thu', num: '12' },
  { id: 'Fri', label: 'Fri', num: '13' },
  { id: 'Sat', label: 'Sat', num: '14' },
  { id: 'Sun', label: 'Sun', num: '15' },
  { id: 'Mon', label: 'Mon', num: '16' },
];
const TIMES = ['7:00 AM', '9:00 AM', '12:30 PM', '6:00 PM', '7:30 PM'];

function RequestFlow({ player, onDone }: { player: Player; onDone: () => void }) {
  const { colors } = useTheme();
  const requestMatch = useApp((s) => s.requestMatch);
  const [day, setDay] = useState(DAYS[2]);
  const [time, setTime] = useState(TIMES[1]);
  const [courtId, setCourtId] = useState(player.homeCourtId);
  const [format, setFormat] = useState<Match['format']>('Singles');
  const [sent, setSent] = useState(false);
  const court = courtById(courtId);
  const nearby = courts.slice().sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4);
  const first = player.name.split(' ')[0];

  if (sent) {
    return (
      <View style={styles.success}>
        <Animated.View entering={ZoomIn.springify().damping(10).stiffness(180)} style={[styles.successBadge, { backgroundColor: colors.accent }]}>
          <Check size={44} color={colors.accentForeground} strokeWidth={3.2} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(150).springify().damping(18)} style={{ alignItems: 'center' }}>
          <Text variant="title2" align="center">
            Request sent to {first}
          </Text>
          <Text variant="subhead" color="muted" align="center" style={{ marginTop: 6, maxWidth: 280 }}>
            {day.label} {day.num} · {time} at {court.name}. We’ll let you know as soon as {first} replies.
          </Text>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(350)} style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
          <Button
            label="View in Matches"
            onPress={() => {
              onDone();
              router.dismissAll();
              router.navigate('/matches');
            }}
            full
          />
          <Button label="Done" variant="ghost" onPress={onDone} full />
        </Animated.View>
        <Confetti play={1} originY={0.15} count={36} />
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar player={player} size={44} />
        <View>
          <Text variant="title3">Play with {first}</Text>
          <Text variant="footnote" color="muted">
            {player.level.toFixed(1)} · usually free {player.availability.toLowerCase()}
          </Text>
        </View>
      </View>

      <View>
        <Label text="Day" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {DAYS.map((d) => (
            <DayCell key={d.id} label={d.label} num={d.num} selected={day.id === d.id} onPress={() => setDay(d)} />
          ))}
        </View>
      </View>

      <View>
        <Label text="Time" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {TIMES.map((t) => (
            <Chip key={t} size="sm" label={t} selected={time === t} onPress={() => setTime(t)} />
          ))}
        </ScrollView>
      </View>

      <View>
        <Label text="Court" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {nearby.map((c) => (
            <Chip
              key={c.id}
              size="sm"
              label={c.name.split(' ').slice(0, 2).join(' ')}
              trailing={`${c.distanceKm}km`}
              selected={courtId === c.id}
              onPress={() => setCourtId(c.id)}
            />
          ))}
        </ScrollView>
      </View>

      <Segmented
        options={[
          { value: 'Singles', label: 'Singles' },
          { value: 'Doubles', label: 'Doubles' },
          { value: 'Rally', label: 'Just rally' },
        ]}
        value={format}
        onChange={setFormat}
      />

      <View style={{ marginTop: 4 }}>
        <SlideToConfirm
          label="Slide to send request"
          onConfirm={() => {
            requestMatch({
              playerId: player.id,
              courtId,
              when: `${day.label} · ${time}`,
              dayLabel: day.label.toUpperCase(),
              dayNum: day.num,
              format,
            });
            setTimeout(() => {
              haptic('success');
              setSent(true);
            }, 260);
          }}
        />
      </View>
    </View>
  );
}

function Label({ text }: { text: string }) {
  return (
    <Text variant="footnote" color="muted" style={{ marginBottom: 8, fontWeight: '600' }}>
      {text}
    </Text>
  );
}

function DayCell({ label, num, selected, onPress }: { label: string; num: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      feedback="select"
      scaleTo={0.92}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[
        styles.day,
        {
          backgroundColor: selected ? colors.inverse : colors.surfaceSunken,
        },
      ]}>
      <Text variant="caption" color={selected ? colors.accent : 'muted'}>
        {label.toUpperCase()}
      </Text>
      <Text variant="title3" color={selected ? 'inverseForeground' : 'foreground'}>
        {num}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingBottom: 30, gap: 14 },
  name: { fontSize: 30, lineHeight: 34, letterSpacing: -1, color: '#FFFFFF', marginTop: 4 },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    backgroundColor: 'rgba(0,0,0,0.18)',
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 13,
  },
  matchCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.xl },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  h: { marginTop: 10, marginBottom: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { paddingHorizontal: 12, height: 30, borderRadius: 15, justifyContent: 'center' },
  homeCourt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  homeArt: { width: 64, height: 64, borderRadius: radius.md, overflow: 'hidden' },
  nav: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  day: { flex: 1, height: 64, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 2 },
  success: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8, gap: 16 },
  successBadge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
});
