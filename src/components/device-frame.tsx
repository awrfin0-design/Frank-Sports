import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { ScreenProvider } from '@/hooks/use-screen';
import { useChrome } from '@/store/chrome';
import { font, useTheme } from '@/theme';

/**
 * Web-only presentation wrapper. On a desktop browser the app renders inside a
 * phone-sized frame with a simulated status bar and home indicator, so a
 * reviewer sees exactly what the phone build looks like. On phones (and in the
 * native builds) this is a no-op.
 */
const PHONE = { width: 393, height: 852 };
const INSETS = { top: 54, bottom: 30, left: 0, right: 0 };

/**
 * The screen clips its content (overflow hidden), but browsers still scroll such a
 * box to reveal a focused element, e.g. a control inside a sheet that has slid
 * off-screen. A phone screen never scrolls, so undo any scroll right away.
 */
function useNoBrowserScroll() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!el || typeof el.addEventListener !== 'function') return;
    // Scroll events don't bubble, but they can be caught on the way down.
    const reset = (e: Event) => {
      const t = e.target as HTMLElement;
      if (!(t instanceof HTMLElement) || !(t.scrollTop || t.scrollLeft)) return;
      const cs = getComputedStyle(t);
      const clips = (v: string) => v === 'hidden' || v === 'clip' || v === 'visible';
      if (clips(cs.overflowX) && clips(cs.overflowY)) {
        t.scrollTop = 0;
        t.scrollLeft = 0;
      }
    };
    el.addEventListener('scroll', reset, true);
    return () => el.removeEventListener('scroll', reset, true);
  });
  return ref;
}

function isRealPhone() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 500;
}

export function DeviceFrame({ children }: { children: ReactNode }) {
  const win = useWindowDimensions();
  const screenRef = useNoBrowserScroll();
  const framed = Platform.OS === 'web' && !isRealPhone();
  if (!framed) return <>{children}</>;

  // The screen always keeps true iPhone proportions; the whole device is scaled
  // (CSS zoom keeps pointer coordinates consistent) to fit small windows.
  const screen = PHONE;
  const scale = Math.min(1, (win.width - 40) / (PHONE.width + 20), (win.height - 40) / (PHONE.height + 20));

  return (
    <View style={styles.stage}>
      {/* @ts-expect-error web-only CSS zoom keeps pointer coordinates right while scaling */}
      <View style={[styles.phone, { width: screen.width + 20, height: screen.height + 20, zoom: scale }]}>
        <View ref={screenRef} style={[styles.screen, screen]}>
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
  const intro = useChrome((s) => s.intro);
  const chosen = useChrome((s) => s.lightContent) ?? scheme === 'dark';
  const light = intro || chosen;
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

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F1EE',
    padding: 20,
  },
  phone: {
    borderRadius: 64,
    padding: 10,
    backgroundColor: '#1B201D',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    boxShadow: '0 30px 60px rgba(0,0,0,0.18)',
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
});
