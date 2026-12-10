import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowUp, CalendarCheck, Phone } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TypingDots } from '@/components/typing-dots';
import { Avatar } from '@/components/ui/avatar';
import { Chip } from '@/components/ui/chip';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { courtById, playerById } from '@/data/mock';
import type { Message } from '@/data/types';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { font, radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

const REPLIES = [
  'Sounds great! 🎾',
  'Perfect, see you there',
  'I’ll grab court 3 if it’s free',
  'Bringing a fresh can of balls',
  'Haha deal. Loser buys coffee ☕️',
];
const QUICK = ['On my way 🎾', 'Running 5 min late', 'Which court?', 'Good game!'];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const convo = useApp((s) => s.conversations.find((c) => c.id === id));
  const sendMessage = useApp((s) => s.sendMessage);
  const receiveMessage = useApp((s) => s.receiveMessage);
  const markRead = useApp((s) => s.markRead);
  const match = useApp((s) => s.matches.find((m) => m.playerId === convo?.playerId && m.status !== 'sent'));
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const [initialCount] = useState(convo?.messages.length ?? 0);
  const replyIndex = useRef(0);

  useEffect(() => {
    if (convo?.unread) markRead(convo.id);
  }, [convo?.unread, convo?.id, markRead]);

  if (!convo) return null;
  const player = playerById(convo.playerId);

  const send = (body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    haptic('tap');
    sendMessage(convo.id, trimmed);
    setText('');
    // Demo: the other player "types" and replies, as Supabase Realtime would deliver it.
    setTimeout(() => setTyping(true), 700);
    setTimeout(() => {
      setTyping(false);
      receiveMessage(convo.id, REPLIES[replyIndex.current++ % REPLIES.length]);
      haptic('tap');
    }, 2300);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: insets.top + 6, borderColor: colors.border, backgroundColor: colors.surface }]}>
        <IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} />
        <PressableScale
          onPress={() => router.push(`/player/${player.id}`)}
          scaleTo={0.97}
          feedback="none"
          style={styles.who}>
          <Avatar player={player} size={38} />
          <View>
            <Text variant="bodyStrong">{player.name}</Text>
            <Animated.View key={String(typing)} entering={FadeIn.duration(150)}>
              <Text variant="caption" color={typing ? 'success' : 'muted'}>
                {typing ? 'typing…' : player.online ? 'Active now' : 'Active 2h ago'}
              </Text>
            </Animated.View>
          </View>
        </PressableScale>
        <IconButton icon={Phone} label="Call" onPress={() => haptic('tap')} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}>
          {match ? <MatchContext courtId={match.courtId} when={match.when} confirmed={match.status === 'confirmed'} /> : null}
          <Text variant="caption" color="subtle" align="center" style={{ marginVertical: 10 }}>
            TODAY
          </Text>
          {convo.messages.map((m, i) => (
            <Bubble
              key={m.id}
              message={m}
              animate={i >= initialCount}
              tail={convo.messages[i + 1]?.from !== m.from}
            />
          ))}
          {typing ? (
            <Animated.View entering={FadeInDown.springify().damping(18)} exiting={FadeOut.duration(120)}>
              <TypingDots />
            </Animated.View>
          ) : null}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
          {QUICK.map((q) => (
            <Chip key={q} size="sm" label={q} selected={false} onPress={() => send(q)} />
          ))}
        </ScrollView>

        <View
          style={[
            styles.composer,
            { paddingBottom: insets.bottom + 8, borderColor: colors.border, backgroundColor: colors.surface },
          ]}>
          <View style={[styles.inputWrap, { backgroundColor: colors.surfaceSunken }]}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={`Message ${player.name.split(' ')[0]}`}
              placeholderTextColor={colors.subtle}
              onSubmitEditing={() => send(text)}
              returnKeyType="send"
              style={[
                font('400'),
                styles.input,
                { color: colors.foreground },
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              ]}
            />
          </View>
          <SendButton active={text.trim().length > 0} onPress={() => send(text)} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function SendButton({ active, onPress }: { active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const v = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    v.set(withSpring(active ? 1 : 0, spring.bouncy));
  }, [active, v]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 0.7 + v.get() * 0.3 }, { rotate: `${(1 - v.get()) * -90}deg` }],
    opacity: 0.35 + v.get() * 0.65,
  }));
  return (
    <PressableScale onPress={onPress} disabled={!active} accessibilityLabel="Send" scaleTo={0.85} feedback="none">
      <Animated.View style={[styles.send, { backgroundColor: colors.accent }, style]}>
        <ArrowUp size={22} color={colors.accentForeground} strokeWidth={2.8} />
      </Animated.View>
    </PressableScale>
  );
}

function Bubble({ message, animate, tail }: { message: Message; animate: boolean; tail: boolean }) {
  const { colors } = useTheme();
  const mine = message.from === 'me';
  return (
    <Animated.View
      entering={animate ? FadeInDown.springify().damping(16).stiffness(220) : undefined}
      layout={LinearTransition.springify().damping(22)}
      style={[styles.bubbleRow, { justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: tail ? 10 : 3 }]}>
      <View
        style={[
          styles.bubble,
          mine
            ? { backgroundColor: colors.inverse, borderBottomRightRadius: tail ? 6 : 20 }
            : {
                backgroundColor: colors.surfaceRaised,
                borderBottomLeftRadius: tail ? 6 : 20,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.border,
              },
        ]}>
        <Text variant="body" color={mine ? 'inverseForeground' : 'foreground'}>
          {message.text}
        </Text>
      </View>
    </Animated.View>
  );
}

function MatchContext({ courtId, when, confirmed }: { courtId: string; when: string; confirmed: boolean }) {
  const { colors } = useTheme();
  const court = courtById(courtId);
  return (
    <PressableScale
      onPress={() => router.push(`/court/${court.id}`)}
      scaleTo={0.98}
      style={[styles.context, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.contextIcon, { backgroundColor: confirmed ? colors.accent : colors.surfaceSunken }]}>
        <CalendarCheck size={18} color={confirmed ? colors.accentForeground : colors.foreground} strokeWidth={2.4} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="subhead" style={{ fontWeight: '700' }}>
          {confirmed ? 'Match confirmed' : 'Match requested'} · {when}
        </Text>
        <Text variant="footnote" color="muted" numberOfLines={1}>
          {court.name}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  list: { padding: 16, paddingBottom: 12 },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  context: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  contextIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputWrap: { flex: 1, minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center' },
  input: { fontSize: 16, paddingVertical: 10 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
