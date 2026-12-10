import { router } from 'expo-router';
import { Check, Clock, MapPin, MessageCircle, Send, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOutLeft,
  LinearTransition,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CourtArt } from '@/components/court-art';
import { LargeTitle } from '@/components/large-title';
import { SwipeCard } from '@/components/swipe-card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { courtById, playerById } from '@/data/mock';
import type { Match } from '@/data/types';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { elevation, radius, useTheme } from '@/theme';
import { stagger } from '@/theme/motion';

type Tab = 'upcoming' | 'requests' | 'sent';

export default function Matches() {
  const insets = useSafeAreaInsets();
  const matches = useApp((s) => s.matches);
  const [tab, setTab] = useState<Tab>('upcoming');
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });

  const upcoming = matches.filter((m) => m.status === 'confirmed');
  const incoming = matches.filter((m) => m.status === 'incoming');
  const sent = matches.filter((m) => m.status === 'sent');
  const list = tab === 'upcoming' ? upcoming : tab === 'requests' ? incoming : sent;

  return (
    <View style={{ flex: 1 }}>
      <LargeTitle title="Matches" scrollY={scrollY} />
      <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'upcoming', label: 'Upcoming', count: upcoming.length },
            { value: 'requests', label: 'Requests', count: incoming.length },
            { value: 'sent', label: 'Sent', count: sent.length },
          ]}
        />
      </View>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 + insets.bottom, gap: 14 }}>
        <Animated.View key={tab} entering={FadeIn.duration(180)} style={{ gap: 14 }}>
          {tab === 'requests' && incoming.length > 0 ? (
            <Text variant="footnote" color="muted">
              Swipe right to accept, left to decline.
            </Text>
          ) : null}
          {list.map((m, i) => (
            <Animated.View
              key={m.id}
              entering={FadeInDown.delay(i * stagger).springify().damping(20)}
              exiting={FadeOutLeft.duration(200)}
              layout={LinearTransition.springify().damping(22)}>
              {tab === 'requests' ? (
                <RequestCard match={m} />
              ) : tab === 'upcoming' && i === 0 ? (
                <NextMatch match={m} />
              ) : (
                <TicketCard match={m} pending={tab === 'sent'} />
              )}
            </Animated.View>
          ))}
          {list.length === 0 ? <Empty tab={tab} /> : null}
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
}

function NextMatch({ match }: { match: Match }) {
  const { colors } = useTheme();
  const player = playerById(match.playerId);
  const court = courtById(match.courtId);
  const conversationFor = useApp((s) => s.conversationFor);
  return (
    <PressableScale
      onPress={() => router.push(`/court/${court.id}`)}
      scaleTo={0.98}
      style={[styles.next, { backgroundColor: colors.inverse }, elevation(2, colors.shadow)]}>
      <View style={styles.nextArt}>
        <CourtArt surface={court.surface} style={StyleSheet.absoluteFill} tilt={-6} />
        <View style={[styles.nextBadge, { backgroundColor: colors.accent }]}>
          <Text variant="caption" color="accentForeground">
            NEXT MATCH · IN 2 DAYS
          </Text>
        </View>
      </View>
      <View style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar player={player} size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="title3" color="inverseForeground">
              {match.format} vs {player.name.split(' ')[0]}
            </Text>
            <Text variant="footnote" color="subtle">
              {player.level.toFixed(1)} · {player.reliability}% shows up
            </Text>
          </View>
          <IconButton
            icon={MessageCircle}
            label="Message"
            variant="glass"
            onPress={() => router.push(`/chat/${conversationFor(player.id).id}`)}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Meta icon={Clock} text={match.when} light />
          <Meta icon={MapPin} text={court.name.split(' ').slice(0, 2).join(' ')} light />
        </View>
      </View>
    </PressableScale>
  );
}

function TicketCard({ match, pending }: { match: Match; pending?: boolean }) {
  const { colors } = useTheme();
  const player = playerById(match.playerId);
  const court = courtById(match.courtId);
  return (
    <PressableScale
      onPress={() => router.push(`/player/${player.id}`)}
      scaleTo={0.98}
      style={[styles.ticket, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.date, { backgroundColor: colors.surfaceSunken }]}>
        <Text variant="caption" color="muted">
          {match.dayLabel}
        </Text>
        <Text variant="title2">{match.dayNum}</Text>
      </View>
      <View style={[styles.perf, { borderColor: colors.borderStrong }]} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="bodyStrong">
          {match.format} with {player.name.split(' ')[0]}
        </Text>
        <Meta icon={Clock} text={match.when.split('· ')[1] ?? match.when} />
        <Meta icon={MapPin} text={court.name} />
      </View>
      {pending ? (
        <View style={[styles.pending, { backgroundColor: colors.surfaceSunken }]}>
          <Send size={12} color={colors.muted} strokeWidth={2.4} />
          <Text variant="caption" color="muted">
            Sent
          </Text>
        </View>
      ) : (
        <Avatar player={player} size={36} />
      )}
    </PressableScale>
  );
}

function RequestCard({ match }: { match: Match }) {
  const { colors } = useTheme();
  const acceptMatch = useApp((s) => s.acceptMatch);
  const declineMatch = useApp((s) => s.declineMatch);
  const showToast = useApp((s) => s.showToast);
  const player = playerById(match.playerId);
  const court = courtById(match.courtId);

  const accept = () => {
    acceptMatch(match.id);
    showToast(`You’re playing ${player.name.split(' ')[0]}`, `${match.when} · ${court.name}`);
  };
  const decline = () => declineMatch(match.id);

  return (
    <SwipeCard onAccept={accept} onDecline={decline}>
      <View style={[styles.request, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar player={player} size={50} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{player.name}</Text>
            <Text variant="footnote" color="muted">
              wants to play {match.format.toLowerCase()} · {player.level.toFixed(1)}
            </Text>
          </View>
        </View>
        <View style={[styles.requestMeta, { backgroundColor: colors.surfaceSunken }]}>
          <Meta icon={Clock} text={match.when} />
          <Meta icon={MapPin} text={court.name.split(' ').slice(0, 2).join(' ')} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Decline"
            variant="secondary"
            size="md"
            icon={X}
            style={{ flex: 1 }}
            onPress={() => {
              haptic('warning');
              decline();
            }}
          />
          <Button
            label="Accept"
            variant="accent"
            size="md"
            icon={Check}
            style={{ flex: 1 }}
            onPress={() => {
              haptic('success');
              accept();
            }}
          />
        </View>
      </View>
    </SwipeCard>
  );
}

function Meta({ icon: Icon, text, light }: { icon: typeof Clock; text: string; light?: boolean }) {
  const { colors } = useTheme();
  const c = light ? colors.subtle : colors.muted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon size={14} color={c} strokeWidth={2.2} />
      <Text variant="footnote" color={light ? 'inverseForeground' : 'muted'} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function Empty({ tab }: { tab: Tab }) {
  const copy = {
    upcoming: ['No matches yet', 'Find a player on Discover and send a request.'],
    requests: ['You’re all caught up', 'New match requests will show up here.'],
    sent: ['No pending requests', 'Requests you send wait here until they’re answered.'],
  }[tab];
  return (
    <Animated.View entering={FadeIn.delay(100)} style={{ alignItems: 'center', paddingVertical: 60, gap: 8 }}>
      <View style={{ width: 120, height: 80, borderRadius: radius.lg, overflow: 'hidden', marginBottom: 8, opacity: 0.9 }}>
        <CourtArt surface="hard" style={StyleSheet.absoluteFill} />
      </View>
      <Text variant="title3">{copy[0]}</Text>
      <Text variant="subhead" color="muted" align="center">
        {copy[1]}
      </Text>
      {tab !== 'requests' ? (
        <Button label="Find players" size="md" style={{ marginTop: 10 }} onPress={() => router.navigate('/')} />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  next: { borderRadius: radius.xxl, overflow: 'hidden' },
  nextArt: { height: 120 },
  nextBadge: { position: 'absolute', left: 14, top: 14, paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center' },
  ticket: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  date: { width: 58, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  perf: { width: 0, height: 56, borderLeftWidth: 1.5, borderStyle: 'dashed' },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, height: 24, borderRadius: 12 },
  request: { padding: 16, gap: 14, borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth },
  requestMeta: { flexDirection: 'row', gap: 16, padding: 12, borderRadius: radius.md },
});
