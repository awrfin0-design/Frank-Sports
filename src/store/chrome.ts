import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { create } from 'zustand';

/**
 * Which status bar style the focused screen wants. Screens with a dark hero
 * (onboarding, court headers) ask for light content; everything else follows
 * the theme.
 */
type Chrome = {
  lightContent: boolean | null;
  /** True while the launch intro covers the screen. */
  intro: boolean;
  set: (v: boolean | null) => void;
};

export const useChrome = create<Chrome>()((set) => ({
  lightContent: null,
  intro: false,
  set: (lightContent) => set({ lightContent }),
}));

export function useLightStatusBar(light: boolean) {
  useFocusEffect(
    useCallback(() => {
      useChrome.getState().set(light);
      return () => useChrome.getState().set(null);
    }, [light]),
  );
}
