import { Bell, ChevronRight, Info, MapPin, RotateCcw, Shield, Smartphone, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LargeTitle } from '@/components/large-title';
import { Avatar } from '@/components/ui/avatar';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { levelLabel } from '@/data/mock';
import { haptic } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { useSettings, type ThemePreference } from '@/store/settings';
import { radius, useTheme } from '@/theme';
import { spring, stagger } from '@/theme/motion';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const profile = useSettings((s) => s.profile);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const hapticsOn = useSettings((s) => s.haptics);
  const setHaptics = useSettings((s) => s.setHaptics);
  const resetOnboarding = useSettings((s) => s.resetOnboarding);
  const showToast = useApp((s) => s.showToast);
  const matches = useApp((s) => s.matches.filter((m) => m.status === 'confirmed').length);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });

  const days = Object.entries(profile.availability).filter(([, v]) => v && v.length).map(([d]) => d);

  return (
    <View style={{ flex: 1 }}>
      <LargeTitle title="Profile" scrollY={scrollY} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 + insets.bottom, gap: 22 }}>
        <Animated.View
          entering={FadeInDown.springify().damping(20)}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Avatar player={{ name: `${profile.name} Rivera`, hue: ['#D9F24A', '#4D9A54'], online: true }} size={68} />
          <View style={{ flex: 1 }}>
            <Text variant="title2">{profile.name} Rivera</Text>
            <Text variant="subhead" color="muted">
              NTRP {profile.level.toFixed(1)} · {levelLabel(profile.level)} ·{' '}
              {profile.playStyle === 'competitive' ? 'Competitive' : 'Casual'}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(stagger).springify().damping(20)} style={styles.stats}>
          <Stat value={String(matches)} label="Upcoming" />
          <Stat value="24" label="Played" />
          <Stat value="100%" label="Shows up" />
        </Animated.View>

        <Section title="Appearance" delay={stagger * 2}>
          <View style={{ padding: 12 }}>
            <Segmented<ThemePreference>
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </View>
          <Row
            icon={Smartphone}
            label="Haptic feedback"
            right={
              <Toggle
                on={hapticsOn}
                onChange={(v) => {
                  setHaptics(v);
                  if (v) haptic('success');
                }}
              />
            }
          />
        </Section>

        <Section title="Playing" delay={stagger * 3}>
          <Row icon={MapPin} label="Home area" value="Golden Park" />
          <Row icon={Bell} label="Availability" value={days.length ? days.join(', ') : 'Not set'} />
          <Row icon={Shield} label="Privacy" value="Approx. location" last />
        </Section>

        <Section title="Prototype" delay={stagger * 4}>
          <Row
            icon={RotateCcw}
            label="Replay onboarding"
            onPress={() => {
              haptic('tap');
              resetOnboarding();
            }}
          />
          <Row
            icon={Info}
            label="About this build"
            onPress={() => showToast('Rally prototype', 'Expo SDK 58 · React Native · Reanimated 4')}
            last
          />
        </Section>
      </Animated.ScrollView>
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

function Section({ title, children, delay }: { title: string; children: ReactNode; delay: number }) {
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify().damping(20)}>
      <Text variant="footnote" color="muted" style={{ marginBottom: 8, marginLeft: 4, fontWeight: '600' }}>
        {title}
      </Text>
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
    </Animated.View>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  right,
  onPress,
  last,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const { colors } = useTheme();
  const content = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}>
      <View style={[styles.rowIcon, { backgroundColor: colors.surfaceSunken }]}>
        <Icon size={17} color={colors.foreground} strokeWidth={2.2} />
      </View>
      <Text variant="callout" style={{ flex: 1 }}>
        {label}
      </Text>
      {value ? (
        <Text variant="subhead" color="muted">
          {value}
        </Text>
      ) : null}
      {right}
      {onPress || value ? <ChevronRight size={18} color={colors.subtle} /> : null}
    </View>
  );
  return onPress ? (
    <PressableScale onPress={onPress} scaleTo={0.99} dim feedback="none">
      {content}
    </PressableScale>
  ) : (
    content
  );
}

/** Custom switch: the knob springs across and squashes slightly while moving. */
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    v.set(withSpring(on ? 1 : 0, spring.snappy));
  }, [on, v]);
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(v.get(), [0, 1], [colors.surfaceSunken, colors.success]),
  }));
  const knob = useAnimatedStyle(() => {
    const mid = 1 - Math.abs(v.get() - 0.5) * 2; // 0 at the ends, 1 mid-travel
    return { transform: [{ translateX: v.get() * 20 }, { scaleX: 1 + mid * 0.25 }] };
  });
  return (
    <Pressable
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      hitSlop={8}>
      <Animated.View style={[styles.toggle, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  section: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 52, height: 32, borderRadius: 16, padding: 3 },
  knob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
  },
});
