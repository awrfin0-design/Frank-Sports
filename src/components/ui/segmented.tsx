import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { elevation, radius, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

import { Text } from './text';

type Option<T extends string> = { value: T; label: string; count?: number };

/** iOS-style segmented control with a sliding thumb. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { colors } = useTheme();
  const [w, setW] = useState(0);
  const segW = (w - 8) / options.length;
  const index = options.findIndex((o) => o.value === value);
  const x = useSharedValue(0);

  useEffect(() => {
    if (segW > 0) x.set(withSpring(index * segW, spring.smooth));
  }, [index, segW, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      style={[styles.wrap, { backgroundColor: colors.surfaceSunken }]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="tablist">
      {w > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            { width: segW, backgroundColor: colors.surfaceRaised },
            elevation(1, colors.shadow),
            thumb,
          ]}
        />
      ) : null}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            style={styles.seg}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                haptic('select');
                onChange(o.value);
              }
            }}>
            <Text variant="subhead" color={active ? 'foreground' : 'muted'} style={{ fontWeight: active ? '700' : '500' }}>
              {o.label}
            </Text>
            {o.count ? (
              <View style={[styles.count, { backgroundColor: active ? colors.inverse : colors.borderStrong }]}>
                <Text variant="caption" color={active ? 'inverseForeground' : 'foreground'} style={{ fontSize: 10 }}>
                  {o.count}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', height: 44, borderRadius: radius.pill, padding: 4 },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.pill },
  seg: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  count: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
});
