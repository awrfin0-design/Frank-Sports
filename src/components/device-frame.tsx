import { type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { ScreenProvider } from '@/hooks/use-screen';
import { useChrome } from '@/store/chrome';
import { brand, font, useTheme } from '@/theme';

/**
 * Web-only presentation wrapper. On a desktop browser the app renders inside a
 * phone-sized frame with a simulated status bar and home indicator, so a
 * reviewer sees exactly what the phone build looks like. On phones (and in the
 * native builds) this is a no-op.
 */
const PHONE = { width: 393, height: 852 };
const INSETS = { top: 54, bottom: 30, left: 0, right: 0 };

function isRealPhone() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 500;
}

export function DeviceFrame({ children }: { children: ReactNode }) {
  const win = useWindowDimensions();
  const framed = Platform.OS === 'web' && !isRealPhone();
  if (!framed) return <>{children}</>;

  // The screen always keeps true iPhone proportions; the whole device is scaled
  // (CSS zoom keeps pointer coordinates consistent) to fit small windows.
  const screen = PHONE;
  const showIntro = win.width >= 1060 && win.height >= 760;
  const availW = win.width - 40 - (showIntro ? 380 + 72 : 0);
  const availH = win.height - 40;
  const scale = Math.min(1, availW / (PHONE.width + 20), availH / (PHONE.height + 20));

  return (
    <View style={styles.stage}>
      {showIntro ? <Intro /> : null}
      <View
        style={[
          styles.phone,
          { width: screen.width + 20, height: screen.height + 20 },
          // @ts-expect-error web-only CSS property
          { zoom: scale },
        ]}>
        <View style={[styles.screen, screen]}>
          <SafeAreaInsetsContext.Provider value={INSETS}>
            <SafeAreaFrameContext.Provider value={{ x: 0, y: 0, ...screen }}>
              <ScreenProvider value={screen}>{children}</ScreenProvider>
              <StatusBarMock />
              <View pointerEvents="none" style={styles.homeIndicatorWrap}>
                <HomeIndicator />
              </View>
            </SafeAreaFrameContext.Provider>
          </SafeAreaInsetsContext.Provider>
        </View>
      </View>
    </View>
  );
}

function StatusBarMock() {
  const { scheme } = useTheme();
  const light = useChrome((s) => s.lightContent) ?? scheme === 'dark';
  const c = light ? '#FFFFFF' : '#0D1311';
  return (
    <View pointerEvents="none" style={styles.status}>
      <Text style={[font('600'), { fontSize: 16, color: c, width: 90, textAlign: 'center' }]}>9:41</Text>
      <View style={styles.island} />
      <View style={{ width: 90, alignItems: 'center' }}>
        <Svg width={68} height={13} viewBox="0 0 68 13">
          <Rect x="0" y="8" width="3" height="5" rx="1" fill={c} />
          <Rect x="5" y="5.5" width="3" height="7.5" rx="1" fill={c} />
          <Rect x="10" y="3" width="3" height="10" rx="1" fill={c} />
          <Rect x="15" y="0.5" width="3" height="12.5" rx="1" fill={c} />
          <Path
            d="M31 3.2a9.6 9.6 0 0 1 12.6 0l-1.3 1.4a7.7 7.7 0 0 0-10 0Zm2.4 2.6a6 6 0 0 1 7.8 0l-1.3 1.4a4.1 4.1 0 0 0-5.2 0Zm3.9 4.6 1.8-1.9a2.4 2.4 0 0 0-3.6 0Z"
            fill={c}
          />
          <Rect x="44" y="1.5" width="21" height="10" rx="3" stroke={c} strokeOpacity={0.4} fill="none" />
          <Rect x="46" y="3.5" width="15" height="6" rx="1.5" fill={c} />
          <Rect x="66" y="5" width="1.6" height="3.5" rx="0.8" fill={c} fillOpacity={0.4} />
        </Svg>
      </View>
    </View>
  );
}

function HomeIndicator() {
  const { scheme } = useTheme();
  return (
    <View
      style={[styles.homeIndicator, { backgroundColor: scheme === 'dark' ? '#FFFFFF' : '#0D1311' }]}
    />
  );
}

function Intro() {
  const tries = [
    'Drag the courts sheet up and down; it snaps between three positions',
    'Tap a map pin, then swipe its card sideways to browse courts',
    'Open a court and scroll; the header stretches and collapses',
    'Request a match, then slide to confirm',
    'Accept an incoming request in Matches',
    'Send a message; the reply types back',
    'Switch light / dark in Profile',
  ];
  return (
    <View style={styles.intro}>
      <View style={styles.logoRow}>
        <View style={styles.logoBall} />
        <Text style={[font('800'), { fontSize: 22, color: '#F2F4EF', letterSpacing: -0.6 }]}>Rally</Text>
      </View>
      <Text style={[font('800'), styles.introTitle]}>Find a court. Find a partner. Play tonight.</Text>
      <Text style={[font('400'), styles.introBody]}>
        Interactive prototype of a native mobile app for recreational tennis, built with Expo and React
        Native. This browser preview runs the same code as the iOS and Android builds; open it on a
        phone to feel the haptics.
      </Text>
      <Text style={[font('700'), styles.tryHead]}>Things to try</Text>
      {tries.map((t) => (
        <View key={t} style={styles.tryRow}>
          <View style={styles.tryDot} />
          <Text style={[font('500'), styles.tryText]}>{t}</Text>
        </View>
      ))}
      <Text style={[font('500'), styles.stack]}>
        Expo SDK 58 · React Native · Reanimated 4 · Gesture Handler 3 · Expo Router · Haptics · Maps
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 72,
    backgroundColor: '#0A0E0C',
    padding: 20,
  },
  phone: {
    borderRadius: 64,
    padding: 10,
    backgroundColor: '#1B201D',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    boxShadow: '0 40px 120px rgba(217,242,74,0.10), 0 30px 60px rgba(0,0,0,0.6)',
  },
  screen: {
    borderRadius: 54,
    overflow: 'hidden',
  },
  status: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    zIndex: 1000,
  },
  island: { width: 124, height: 36, borderRadius: 20, backgroundColor: '#000' },
  homeIndicatorWrap: { position: 'absolute', bottom: 8, left: 0, right: 0, alignItems: 'center', zIndex: 1000 },
  homeIndicator: { width: 136, height: 5, borderRadius: 3, opacity: 0.85 },
  intro: { width: 380, gap: 14 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  logoBall: { width: 22, height: 22, borderRadius: 11, backgroundColor: brand.ball },
  introTitle: { fontSize: 40, lineHeight: 44, letterSpacing: -1.4, color: '#F2F4EF' },
  introBody: { fontSize: 16, lineHeight: 24, color: '#A3ABA6' },
  tryHead: { fontSize: 13, color: brand.ball, marginTop: 10, letterSpacing: 0.2 },
  tryRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tryDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: brand.ball, marginTop: 8 },
  tryText: { fontSize: 15, lineHeight: 22, color: '#D6DBD7', flex: 1 },
  stack: { fontSize: 13, lineHeight: 19, color: '#6B746F', marginTop: 12 },
});
