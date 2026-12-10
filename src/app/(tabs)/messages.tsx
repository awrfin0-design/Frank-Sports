import { router } from 'expo-router';
import { SquarePen } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LargeTitle } from '@/components/large-title';
import { Avatar } from '@/components/ui/avatar';
import { IconButton } from '@/components/ui/icon-button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { playerById, players } from '@/data/mock';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme';
import { stagger } from '@/theme/motion';

export default function Messages() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const conversations = useApp((s) => s.conversations);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });
  const online = players.filter((p) => p.online);

  return (
    <View style={{ flex: 1 }}>
      <LargeTitle
        title="Messages"
        scrollY={scrollY}
        right={<IconButton icon={SquarePen} label="New message" onPress={() => haptic('tap')} />}
      />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <Text variant="footnote" color="muted" style={{ paddingHorizontal: 20, marginBottom: 10, fontWeight: '600' }}>
          On court today
        </Text>
        <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.online}>
          {online.map((p, i) => (
            <Animated.View key={p.id} entering={FadeInDown.delay(i * stagger).springify().damping(18)}>
              <PressableScale
                onPress={() => router.push(`/player/${p.id}`)}
                scaleTo={0.9}
                style={{ alignItems: 'center', width: 64 }}>
                <Avatar player={p} size={60} ring />
                <Text variant="caption" style={{ marginTop: 6 }} numberOfLines={1}>
                  {p.name.split(' ')[0]}
                </Text>
              </PressableScale>
            </Animated.View>
          ))}
        </Animated.ScrollView>

        <View style={{ marginTop: 10 }}>
          {conversations.map((c, i) => {
            const p = playerById(c.playerId);
            const last = c.messages[c.messages.length - 1];
            return (
              <Animated.View
                key={c.id}
                entering={FadeInDown.delay(80 + i * stagger).springify().damping(20)}
                layout={LinearTransition.springify().damping(22)}>
                <PressableScale
                  onPress={() => router.push(`/chat/${c.id}`)}
                  scaleTo={0.985}
                  dim
                  style={styles.row}>
                  <Avatar player={p} size={54} />
                  <View style={[styles.rowBody, { borderColor: colors.border }]}>
                    <View style={styles.rowTop}>
                      <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                        {p.name}
                      </Text>
                      <Text variant="footnote" color={c.unread ? 'foreground' : 'subtle'}>
                        {last?.at ?? ''}
                      </Text>
                    </View>
                    <View style={styles.rowTop}>
                      <Text
                        variant="subhead"
                        color={c.unread ? 'foreground' : 'muted'}
                        numberOfLines={1}
                        style={{ flex: 1, fontWeight: c.unread ? '600' : '400' }}>
                        {last ? `${last.from === 'me' ? 'You: ' : ''}${last.text}` : 'Say hi 👋'}
                      </Text>
                      {c.unread ? (
                        <View style={[styles.unread, { backgroundColor: colors.accent }]}>
                          <Text variant="caption" color="accentForeground">
                            {c.unread}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  online: { paddingHorizontal: 20, gap: 14, paddingBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 20 },
  rowBody: { flex: 1, paddingVertical: 16, paddingRight: 20, gap: 3, borderBottomWidth: StyleSheet.hairlineWidth },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unread: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
});
