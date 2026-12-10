import { createContext, useContext, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Size of the screen the app is drawn into. On a phone that is the window. In the
 * web preview the app runs inside a device frame, so components ask this hook
 * instead of the window — layouts then match a real phone exactly.
 */
type Screen = { width: number; height: number };

const ScreenContext = createContext<Screen | null>(null);

export function ScreenProvider({ value, children }: { value: Screen; children: ReactNode }) {
  return <ScreenContext.Provider value={value}>{children}</ScreenContext.Provider>;
}

export function useScreen(): Screen {
  const framed = useContext(ScreenContext);
  const win = useWindowDimensions();
  return framed ?? { width: win.width, height: win.height };
}
