import { CheckCircle2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOutUp, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useApp } from '@/store/app';
import { elevation, radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

/** Dynamic-Island style confirmation toast that drops in from the top. */
export function Toast() {
  const toast = useApp((s) => s.toast);
  const clear = useApp((s) => s.clearToast);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clear, 2600);
    return () => clearTimeout(t);
  }, [toast, clear]);

  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + 6 }]}>
      {toast ? (
        <Animated.View
          key={toast.id}
          entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness)}
          exiting={FadeOutUp.duration(220)}
          layout={LinearTransition}
          style={[styles.toast, { backgroundColor: colors.inverse }, elevation(3, colors.shadow)]}>
          <CheckCircle2 size={22} color={colors.accent} strokeWidth={2.4} />
          <View style={{ flexShrink: 1 }}>
            <Text variant="subhead" color="inverseForeground" style={{ fontWeight: '700' }}>
              {toast.title}
            </Text>
            {toast.body ? (
              <Text variant="footnote" color="subtle" numberOfLines={1}>
                {toast.body}
              </Text>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 999 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 20,
    borderRadius: radius.xxl,
    maxWidth: 340,
  },
});
