import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettings } from '@/store/settings';

/**
 * Semantic haptics. Screens never call expo-haptics directly — they describe
 * *what happened* and this module decides how it should feel. That keeps the
 * haptic language consistent and lets users turn it off in one place.
 *
 *  tap        light tick for most presses
 *  select     selection changed (chips, segmented controls, tab bar)
 *  tick       scrubbing through discrete values (sliders, pickers)
 *  snap       a sheet or card settled into a detent
 *  thud       something heavy happened (swipe-to-confirm reached the end)
 *  success    a flow completed (match confirmed, message sent)
 *  warning    something needs attention (declined, validation)
 */
type HapticKind = 'tap' | 'select' | 'tick' | 'snap' | 'thud' | 'success' | 'warning';

const supported = Platform.OS === 'ios' || Platform.OS === 'android';

export function haptic(kind: HapticKind) {
  if (!supported || !useSettings.getState().haptics) return;
  switch (kind) {
    case 'tap':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'select':
    case 'tick':
      Haptics.selectionAsync();
      break;
    case 'snap':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      break;
    case 'thud':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      break;
    case 'success':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'warning':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
  }
}
