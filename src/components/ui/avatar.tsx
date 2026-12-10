import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import type { Player } from '@/data/types';
import { useTheme } from '@/theme';

import { Text } from './text';

type Props = { player: Pick<Player, 'name' | 'hue' | 'online'>; size?: number; ring?: boolean };

export function Avatar({ player, size = 48, ring }: Props) {
  const { colors } = useTheme();
  const initials = player.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);
  const dot = Math.max(10, size * 0.24);

  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient
        colors={player.hue}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2 },
          ring && { borderWidth: 3, borderColor: colors.surface },
        ]}>
        <Text
          style={{ fontSize: size * 0.36, lineHeight: size * 0.44, letterSpacing: -0.5 }}
          variant="bodyStrong"
          color="#FFFFFF">
          {initials}
        </Text>
      </LinearGradient>
      {player.online ? (
        <View
          style={[
            styles.dot,
            {
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: colors.success,
              borderColor: colors.surface,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  dot: { position: 'absolute', right: 0, bottom: 0, borderWidth: 2 },
});
