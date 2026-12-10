import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { ArrowLeft, ArrowRight, Check, MapPin } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOutLeft,
  FadeOutRight,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path } from 'react-native-svg';

import { BouncingBall } from '@/components/bouncing-ball';
import { Confetti } from '@/components/confetti';
import { LevelSlider } from '@/components/level-slider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { levelLabel, players } from '@/data/mock';
import { haptic } from '@/lib/haptics';
import { useChrome } from '@/store/chrome';
import { useSettings, type Day, type DayPart, type Sport } from '@/store/settings';
import { brand, font, radius, useTheme } from '@/theme';
import { spring, stagger } from '@/theme/motion';

const STEPS = ['welcome', 'sport', 'level', 'availability', 'location', 'done'] as const;

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withSpring(step / (STEPS.length - 1), spring.smooth));
  }, [step, progress]);

  const go = (delta: 1 | -1) => {
    setDir(delta);
    setStep((s) => Math.min(Math.max(s + delta, 0), STEPS.length - 1));
  };

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  const name = STEPS[step];
  const dark = name === 'welcome' || name === 'done';
  const { scheme } = useTheme();

  useEffect(() => {
    useChrome.getState().set(dark ? true : scheme === 'dark');
    return () => useChrome.getState().set(null);
  }, [dark, scheme]);

  return (
    <View style={[styles.root, { backgroundColor: dark ? brand.ink : colors.background }]}>
      {step > 0 && step < STEPS.length - 1 ? (
        <Animated.View entering={FadeIn} style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <PressableScale
            onPress={() => go(-1)}
            accessibilityLabel="Back"
            scaleTo={0.85}
            style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ArrowLeft size={20} color={colors.foreground} strokeWidth={2.4} />
          </PressableScale>
          <View style={[styles.track, { backgroundColor: colors.surfaceSunken }]}>
            <Animated.View style={[styles.trackFill, { backgroundColor: colors.foreground }, barStyle]} />
          </View>
          <Text variant="footnote" color="muted" style={{ width: 36, textAlign: 'right' }}>
            {step}/{STEPS.length - 2}
          </Text>
        </Animated.View>
      ) : null}

      <Animated.View
        key={name}
        entering={(dir > 0 ? FadeInRight : FadeInLeft).springify().damping(24).stiffness(220)}
        exiting={(dir > 0 ? FadeOutLeft : FadeOutRight).duration(160)}
        style={{ flex: 1 }}>
        {name === 'welcome' && <Welcome onNext={() => go(1)} />}
        {name === 'sport' && <SportStep onNext={() => go(1)} />}
        {name === 'level' && <LevelStep onNext={() => go(1)} />}
        {name === 'availability' && <AvailabilityStep onNext={() => go(1)} />}
        {name === 'location' && <LocationStep onNext={() => go(1)} />}
        {name === 'done' && <Done />}
      </Animated.View>
    </View>
  );
}

/* ----------------------------------------------------------------------------- */

function StepShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.shell, { paddingBottom: insets.bottom + 16 }]}>
      <Animated.View entering={FadeInDown.delay(40).springify().damping(22)}>
        <Text variant="title1">{title}</Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(40 + stagger).springify().damping(22)}>
        <Text variant="body" color="muted" style={{ marginTop: 8 }}>
          {subtitle}
        </Text>
      </Animated.View>
      <View style={{ flex: 1, marginTop: 28 }}>{children}</View>
      <Animated.View entering={FadeInDown.delay(200).springify().damping(22)}>{footer}</Animated.View>
    </View>
  );
}

function Welcome({ onNext }: { onNext: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.welcome, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <Animated.View entering={FadeIn.duration(600)} style={styles.logoRow}>
        <View style={styles.logoBall} />
        <Text style={[font('800'), { fontSize: 20, color: '#F2F4EF', letterSpacing: -0.5 }]}>Rally</Text>
      </Animated.View>

      <View style={styles.heroArt}>
        <PerspectiveCourt />
        <LinearGradient
          colors={['rgba(13,19,17,0)', brand.ink]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 90 }}
          pointerEvents="none"
        />
        <View style={{ position: 'absolute', bottom: 36 }}>
          <BouncingBall size={64} height={140} />
        </View>
      </View>

      <Animated.View entering={FadeInDown.delay(150).springify().damping(20)}>
        <Text style={[font('800'), styles.welcomeTitle]}>Find your{'\n'}next rally.</Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(150 + stagger * 2).springify().damping(20)}>
        <Text style={[font('400'), styles.welcomeBody]}>
          Discover courts nearby, meet players at your level, and lock in a match in under a minute.
        </Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(150 + stagger * 4).springify().damping(20)} style={{ marginTop: 28 }}>
        <Button label="Get started" variant="accent" icon={ArrowRight} onPress={onNext} full />
        <Text style={[font('500'), { color: '#6B746F', fontSize: 13, textAlign: 'center', marginTop: 14 }]}>
          Takes about 30 seconds
        </Text>
      </Animated.View>
    </View>
  );
}

function PerspectiveCourt() {
  // vanishing-point court lines that slowly drift, giving the hero depth
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: drift.get() * 10 }, { scale: 1.02 + drift.get() * 0.03 }] }));
  const c = 'rgba(217,242,74,0.22)';
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice">
        <Path d="M120 40 L280 40 L390 320 L10 320 Z" fill="rgba(217,242,74,0.04)" stroke={c} strokeWidth="2" />
        <Line x1="140" y1="40" x2="62" y2="320" stroke={c} strokeWidth="1.5" />
        <Line x1="260" y1="40" x2="338" y2="320" stroke={c} strokeWidth="1.5" />
        <Line x1="104" y1="170" x2="296" y2="170" stroke={c} strokeWidth="1.5" />
        <Line x1="200" y1="170" x2="200" y2="320" stroke={c} strokeWidth="1.5" />
        <Line x1="150" y1="98" x2="250" y2="98" stroke="rgba(255,255,255,0.35)" strokeWidth="3" />
      </Svg>
    </Animated.View>
  );
}

const SPORTS: { id: Sport; label: string; emoji: string; soon?: boolean }[] = [
  { id: 'tennis', label: 'Tennis', emoji: '🎾' },
  { id: 'pickleball', label: 'Pickleball', emoji: '🏓', soon: true },
  { id: 'padel', label: 'Padel', emoji: '🥎', soon: true },
  { id: 'squash', label: 'Squash', emoji: '🟡', soon: true },
];

function SportStep({ onNext }: { onNext: () => void }) {
  const sports = useSettings((s) => s.profile.sports);
  const update = useSettings((s) => s.updateProfile);
  const toggle = (id: Sport) =>
    update({ sports: sports.includes(id) ? sports.filter((s) => s !== id) : [...sports, id] });

  return (
    <StepShell
      title="What do you play?"
      subtitle="Pick as many as you like. We’re starting with tennis, and we’ll let you know when the others open up."
      footer={<Button label="Continue" onPress={onNext} disabled={sports.length === 0} full />}>
      <View style={styles.sportGrid}>
        {SPORTS.map((s, i) => (
          <Animated.View
            key={s.id}
            entering={FadeInDown.delay(120 + i * stagger).springify().damping(20)}
            style={styles.sportCell}>
            <SportCard {...s} selected={sports.includes(s.id)} onPress={() => toggle(s.id)} />
          </Animated.View>
        ))}
      </View>
    </StepShell>
  );
}

function SportCard({
  label,
  emoji,
  soon,
  selected,
  onPress,
}: {
  label: string;
  emoji: string;
  soon?: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const check = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    check.set(withSpring(selected ? 1 : 0, spring.bouncy));
  }, [selected, check]);
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: check.get() }], opacity: check.get() }));
  const emojiStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${check.get() * -12}deg` }, { scale: 1 + check.get() * 0.12 }] }));

  return (
    <PressableScale
      onPress={onPress}
      feedback="select"
      scaleTo={0.95}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      style={[
        styles.sportCard,
        {
          backgroundColor: selected ? colors.inverse : colors.surface,
          borderColor: selected ? colors.inverse : colors.border,
        },
      ]}>
      <Animated.Text style={[{ fontSize: 40 }, emojiStyle]}>{emoji}</Animated.Text>
      <View>
        <Text variant="title3" color={selected ? colors.inverseForeground : colors.foreground}>
          {label}
        </Text>
        <Text variant="footnote" color={selected ? colors.subtle : colors.muted}>
          {soon ? 'Coming soon' : '214 players nearby'}
        </Text>
      </View>
      <Animated.View style={[styles.check, { backgroundColor: colors.accent }, checkStyle]}>
        <Check size={14} color={colors.accentForeground} strokeWidth={3.2} />
      </Animated.View>
    </PressableScale>
  );
}

const LEVEL_COPY: Record<string, string> = {
  Beginner: 'Learning the strokes and keeping the ball in play.',
  Improver: 'Consistent rallies at medium pace. Starting to play points.',
  Intermediate: 'Reliable strokes with direction and spin; you can play a full set.',
  Advanced: 'Weapons, variety, and a tactical plan. Tournament-ready.',
  Expert: 'College / open-level. You hit hard and you hit smart.',
};

function LevelStep({ onNext }: { onNext: () => void }) {
  const level = useSettings((s) => s.profile.level);
  const style = useSettings((s) => s.profile.playStyle);
  const update = useSettings((s) => s.updateProfile);
  const label = levelLabel(level);

  return (
    <StepShell
      title="What’s your level?"
      subtitle="We use NTRP ratings to match you with players who’ll give you a good game."
      footer={<Button label="Continue" onPress={onNext} full />}>
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <Animated.View key={level} entering={FadeInDown.springify().damping(14).stiffness(300)}>
          <Text style={[font('800'), { fontSize: 76, lineHeight: 84, letterSpacing: -3 }]} color="foreground">
            {level.toFixed(1)}
          </Text>
        </Animated.View>
        <Animated.View key={label} entering={FadeIn.duration(220)} style={{ alignItems: 'center' }}>
          <Text variant="title3">{label}</Text>
          <Text variant="subhead" color="muted" align="center" style={{ marginTop: 6, maxWidth: 300, minHeight: 40 }}>
            {LEVEL_COPY[label]}
          </Text>
        </Animated.View>
      </View>
      <LevelSlider value={level} onChange={(v) => update({ level: v })} />
      <View style={styles.sliderLabels}>
        <Text variant="caption" color="subtle">2.0</Text>
        <Text variant="caption" color="subtle">4.0</Text>
        <Text variant="caption" color="subtle">6.0</Text>
      </View>

      <Text variant="footnote" color="muted" style={{ marginTop: 28, marginBottom: 10 }}>
        I’m mostly here for…
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Chip label="Casual hits" selected={style === 'casual'} onPress={() => update({ playStyle: 'casual' })} />
        <Chip
          label="Competitive sets"
          selected={style === 'competitive'}
          onPress={() => update({ playStyle: 'competitive' })}
        />
      </View>
    </StepShell>
  );
}

const DAYS: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PARTS: { id: DayPart; label: string }[] = [
  { id: 'morning', label: 'AM' },
  { id: 'midday', label: 'Mid' },
  { id: 'evening', label: 'PM' },
];

function AvailabilityStep({ onNext }: { onNext: () => void }) {
  const availability = useSettings((s) => s.profile.availability);
  const update = useSettings((s) => s.updateProfile);
  const { colors } = useTheme();

  const toggle = (d: Day, p: DayPart) => {
    const cur = availability[d] ?? [];
    const next = cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p];
    update({ availability: { ...availability, [d]: next } });
  };
  const preset = (days: Day[], part: DayPart) => {
    haptic('select');
    const next = { ...availability };
    days.forEach((d) => (next[d] = Array.from(new Set([...(next[d] ?? []), part]))));
    update({ availability: next });
  };
  const slots = Object.values(availability).reduce((n, v) => n + (v?.length ?? 0), 0);

  return (
    <StepShell
      title="When can you play?"
      subtitle="Tap the times that usually work. You can always fine-tune this later."
      footer={<Button label={slots ? `Continue · ${slots} slots` : 'Skip for now'} onPress={onNext} full />}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        <Chip size="sm" label="Weeknights" selected={false} onPress={() => preset(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 'evening')} />
        <Chip size="sm" label="Weekend mornings" selected={false} onPress={() => preset(['Sat', 'Sun'], 'morning')} />
      </View>
      <View style={styles.grid}>
        <View style={styles.gridRow}>
          <View style={styles.gridLabel} />
          {PARTS.map((p) => (
            <Text key={p.id} variant="caption" color="subtle" align="center" style={{ flex: 1 }}>
              {p.label}
            </Text>
          ))}
        </View>
        {DAYS.map((d, row) => (
          <Animated.View
            key={d}
            entering={FadeInDown.delay(100 + row * 30).springify().damping(22)}
            style={styles.gridRow}>
            <Text variant="subhead" style={[styles.gridLabel, { fontWeight: '600' }]}>
              {d}
            </Text>
            {PARTS.map((p) => (
              <SlotCell
                key={p.id}
                on={(availability[d] ?? []).includes(p.id)}
                onPress={() => toggle(d, p.id)}
                colors={colors}
              />
            ))}
          </Animated.View>
        ))}
      </View>
    </StepShell>
  );
}

function SlotCell({
  on,
  onPress,
  colors,
}: {
  on: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    v.set(withSpring(on ? 1 : 0, spring.bouncy));
  }, [on, v]);
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: v.get() }], opacity: v.get() }));
  return (
    <PressableScale
      onPress={onPress}
      feedback="select"
      scaleTo={0.9}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[styles.cell, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Animated.View style={[styles.cellFill, { backgroundColor: colors.accent }, dot]} />
    </PressableScale>
  );
}

function LocationStep({ onNext }: { onNext: () => void }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  const enable = async () => {
    setBusy(true);
    try {
      if (Platform.OS !== 'web') await Location.requestForegroundPermissionsAsync();
    } catch {}
    setBusy(false);
    haptic('success');
    onNext();
  };

  return (
    <StepShell
      title="Courts near you"
      subtitle="Share your location to see courts, open slots and players within a few minutes of you. We never show your exact location to other players."
      footer={
        <View style={{ gap: 10 }}>
          <Button label="Enable location" icon={MapPin} onPress={enable} loading={busy} full />
          <Button label="Not now" variant="ghost" onPress={onNext} full />
        </View>
      }>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Radar color={colors.foreground} />
      </View>
    </StepShell>
  );
}

function Radar({ color }: { color: string }) {
  return (
    <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
      {[0, 1, 2].map((i) => (
        <Ring key={i} delay={i * 700} color={color} />
      ))}
      <View style={[styles.radarPin, { backgroundColor: brand.ball }]}>
        <MapPin size={30} color={brand.ink} strokeWidth={2.4} />
      </View>
    </View>
  );
}

function Ring({ delay, color }: { delay: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2100, easing: Easing.out(Easing.quad) }), -1, false)));
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 0.3 + t.get() * 0.9 }], opacity: 0.35 * (1 - t.get()) }));
  return <Animated.View style={[styles.ring, { borderColor: color }, style]} />;
}

function Done() {
  const insets = useSafeAreaInsets();
  const complete = useSettings((s) => s.completeOnboarding);
  const level = useSettings((s) => s.profile.level);
  const [burst, setBurst] = useState(0);
  const nearby = players.filter((p) => Math.abs(p.level - level) <= 0.5).length + 9;

  useEffect(() => {
    const t = setTimeout(() => {
      haptic('success');
      setBurst(1);
    }, 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={[styles.welcome, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View entering={FadeIn.delay(150).springify()} style={styles.doneBadge}>
          <Check size={56} color={brand.ink} strokeWidth={3} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(350).springify().damping(18)}>
          <Text style={[font('800'), styles.welcomeTitle, { textAlign: 'center', marginTop: 32 }]}>
            You’re all set.
          </Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(350 + stagger * 2).springify().damping(18)}>
          <Text style={[font('400'), styles.welcomeBody, { textAlign: 'center' }]}>
            <Text style={[font('700'), { color: brand.ball, fontSize: 17 }]}>{nearby} players</Text> near your
            level are looking for a game this week.
          </Text>
        </Animated.View>
      </View>
      <Animated.View entering={FadeInDown.delay(600).springify().damping(20)}>
        <Button
          label="Start exploring"
          variant="accent"
          icon={ArrowRight}
          onPress={() => {
            haptic('tap');
            complete();
          }}
          full
        />
      </Animated.View>
      <Confetti play={burst} originY={0.3} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingBottom: 8 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 3 },
  shell: { flex: 1, paddingHorizontal: 24, paddingTop: 18 },
  welcome: { flex: 1, paddingHorizontal: 24 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoBall: { width: 18, height: 18, borderRadius: 9, backgroundColor: brand.ball },
  heroArt: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', marginHorizontal: -24, marginBottom: 20, marginTop: 8 },
  welcomeTitle: { fontSize: 46, lineHeight: 48, letterSpacing: -2, color: '#F2F4EF' },
  welcomeBody: { fontSize: 17, lineHeight: 25, color: '#A3ABA6', marginTop: 12 },
  sportGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  sportCell: { width: '47.5%' },
  sportCard: {
    height: 156,
    borderRadius: radius.xl,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  check: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  grid: { gap: 8 },
  gridRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gridLabel: { width: 44 },
  cell: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    padding: 4,
  },
  cellFill: { flex: 1, borderRadius: radius.sm },
  ring: { position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 2 },
  radarPin: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBadge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: brand.ball,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
