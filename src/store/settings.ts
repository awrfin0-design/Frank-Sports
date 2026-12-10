import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type Sport = 'tennis' | 'pickleball' | 'padel' | 'squash';
export type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type DayPart = 'morning' | 'midday' | 'evening';

export type Profile = {
  name: string;
  sports: Sport[];
  level: number; // NTRP 2.0 – 6.0
  playStyle: 'casual' | 'competitive';
  availability: Partial<Record<Day, DayPart[]>>;
};

type SettingsState = {
  hydrated: boolean;
  onboarded: boolean;
  theme: ThemePreference;
  haptics: boolean;
  profile: Profile;
  setTheme: (t: ThemePreference) => void;
  setHaptics: (on: boolean) => void;
  updateProfile: (p: Partial<Profile>) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
};

export const defaultProfile: Profile = {
  name: 'Alex',
  sports: ['tennis'],
  level: 3.5,
  playStyle: 'casual',
  availability: { Tue: ['evening'], Thu: ['evening'], Sat: ['morning'] },
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      hydrated: false,
      onboarded: false,
      theme: 'system',
      haptics: true,
      profile: defaultProfile,
      setTheme: (theme) => set({ theme }),
      setHaptics: (haptics) => set({ haptics }),
      updateProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      completeOnboarding: () => set({ onboarded: true }),
      resetOnboarding: () => set({ onboarded: false }),
    }),
    {
      name: 'rally.settings.v1',
      storage: persistStorage,
      partialize: ({ hydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => () => useSettings.setState({ hydrated: true }),
    },
  ),
);
