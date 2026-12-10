import { BlurView } from 'expo-blur';
import { Calendar, Compass, MessageCircle, UserRound, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { Text } from '@/components/ui/text';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { elevation, radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

const ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  index: { icon: Compass, label: 'Discover' },
  matches: { icon: Calendar, label: 'Matches' },
  messages: { icon: MessageCircle, label: 'Messages' },
  profile: { icon: UserRound, label: 'Profile' },
};

/**
 * Floating, frosted tab bar. The active "puck" slides between tabs on a spring,
 * the icon does a small bounce and a selection haptic fires, so switching tabs
 * feels like moving a physical slider rather than swapping pages.
 */
export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { colors, scheme } = useTheme();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const itemW = width / Math.max(count, 1);
  const x = useSharedValue(0);

  const unread = useApp((s) => s.conversations.reduce((n, c) => n + c.unread, 0));
  const incoming = useApp((s) => s.matches.filter((m) => m.status === 'incoming').length);
  const badges: Record<string, number> = { messages: unread, matches: incoming };

  useEffect(() => {
    if (itemW > 0) x.set(withSpring(state.index * itemW, spring.smooth));
  }, [state.index, itemW, x]);

  const puck = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - 6, 12) }]}>
      <View style={[styles.bar, elevation(3, colors.shadow), { borderColor: colors.border }]}>
        <BlurView
          intensity={Platform.OS === 'android' ? 0 : 60}
          tint={scheme === 'dark' ? 'dark' : 'light'}
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor:
                Platform.OS === 'android'
                  ? colors.surfaceRaised
                  : scheme === 'dark'
                    ? 'rgba(20,26,23,0.72)'
                    : 'rgba(255,255,255,0.72)',
            },
          ]}
        />
        <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 ? (
            <Animated.View style={[styles.puckSlot, { width: itemW }, puck]}>
              <View style={[styles.puck, { backgroundColor: colors.inverse }]} />
            </Animated.View>
          ) : null}
          {state.routes.map((route, i) => {
            const meta = ICONS[route.name];
            if (!meta) return null;
            return (
              <TabItem
                key={route.key}
                icon={meta.icon}
                label={meta.label}
                focused={state.index === i}
                badge={badges[route.name] ?? 0}
                onPress={() => {
                  if (state.index !== i) {
                    haptic('select');
                    navigateToTab(route.key);
                  }
                }}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

function TabItem({
  icon: Icon,
  label,
  focused,
  badge,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  focused: boolean;
  badge: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const bump = useSharedValue(1);
  const badgeScale = useSharedValue(badge > 0 ? 1 : 0);

  useEffect(() => {
    if (focused) bump.set(withSequence(withSpring(1.18, spring.snappy), withSpring(1, spring.bouncy)));
  }, [focused, bump]);

  useEffect(() => {
    badgeScale.set(badge > 0 ? withSequence(withSpring(1.3, spring.snappy), withSpring(1, spring.bouncy)) : withSpring(0, spring.snappy));
  }, [badge, badgeScale]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.get() }] }));
  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: badgeScale.get() }] }));
  const fg = focused ? colors.inverseForeground : colors.muted;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      style={styles.item}>
      <Animated.View style={iconStyle}>
        <Icon size={20} color={fg} strokeWidth={focused ? 2.6 : 2.1} />
      </Animated.View>
      <Text variant="caption" color={fg} style={{ marginTop: 2 }}>
        {label}
      </Text>
      <Animated.View style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.surface }, badgeStyle]}>
        <Text variant="caption" color="#FFFFFF" style={{ fontSize: 10, lineHeight: 13 }}>
          {badge}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: {
    height: 66,
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: { flex: 1, flexDirection: 'row', padding: 6 },
  puckSlot: { position: 'absolute', top: 6, bottom: 6, left: 6, paddingHorizontal: 2 },
  puck: { flex: 1, borderRadius: radius.pill },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 4,
    left: '56%',
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
