import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack as JSStack } from 'expo-router/js-stack';
import { Stack as NativeStack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DeviceFrame } from '@/components/device-frame';
import { LaunchIntro } from '@/components/launch-intro';
import { Toast } from '@/components/toast';
import { useChrome } from '@/store/chrome';
import { useSettings } from '@/store/settings';
import { RallyThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const nativeFonts: Record<string, number> =
  Platform.OS === 'web'
    ? {}
    : { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold };

export default function RootLayout() {
  const [fontsLoaded] = useFonts(nativeFonts);
  const hydrated = useSettings((s) => s.hydrated);
  const ready = fontsLoaded && hydrated;
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <RallyThemeProvider>
        <DeviceFrame>
          {ready ? <Navigation /> : <Blank />}
          {intro && ready ? <LaunchIntro onDone={endIntro} /> : null}
        </DeviceFrame>
      </RallyThemeProvider>
    </GestureHandlerRootView>
  );
}

function Blank() {
  const { colors } = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.background }} />;
}

/**
 * Native: the platform's own stack (real UINavigationController / Fragment
 * transitions and edge-swipe back). Web: a JS stack so the preview still slides.
 */
const Stack = (Platform.OS === 'web' ? JSStack : NativeStack) as typeof NativeStack;

function Navigation() {
  const { scheme, colors } = useTheme();
  const onboarded = useSettings((s) => s.onboarded);
  const lightContent = useChrome((s) => s.lightContent) ?? scheme === 'dark';

  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.surface,
        text: colors.foreground,
        border: colors.border,
        primary: colors.foreground,
      },
    };
  }, [scheme, colors]);

  // The JS stack (web) names its background `cardStyle`; the native stack calls it `contentStyle`.
  const webSlide =
    Platform.OS === 'web'
      ? ({ animation: 'slide_from_right', cardStyle: { flex: 1, backgroundColor: colors.background } } as object)
      : {};

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={lightContent ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            ...webSlide,
          }}>
          <Stack.Protected guard={!onboarded}>
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          </Stack.Protected>
          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="court/[id]" />
            <Stack.Screen name="player/[id]" />
            <Stack.Screen name="chat/[id]" />
          </Stack.Protected>
        </Stack>
        <Toast />
      </View>
    </ThemeProvider>
  );
}
