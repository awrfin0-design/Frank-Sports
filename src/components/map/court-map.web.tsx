import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { CITY_CENTER, courts as allCourts } from '@/data/mock';
import { useScreen } from '@/hooks/use-screen';
import { font, useTheme } from '@/theme';
import { spring } from '@/theme/motion';

import { CourtPin } from './court-pin';
import type { CourtMapProps } from './types';

/**
 * Web preview map. Native builds use Apple / Google Maps (court-map.tsx); the
 * browser preview draws an illustrated city instead so it needs no API keys or
 * network tiles. Same props, same pins, same pan-and-focus behaviour.
 */
const W = 1100;
const H = 1200;
const B = { north: 37.832, south: 37.708, west: -122.533, east: -122.362 };

const project = (lat: number, lng: number) => ({
  x: ((lng - B.west) / (B.east - B.west)) * W,
  y: ((B.north - lat) / (B.north - B.south)) * H,
});

export function CourtMap({ courts, selectedId, onSelect, topInset, bottomInset }: CourtMapProps) {
  const { colors, scheme } = useTheme();
  const screen = useScreen();
  const [size, setSize] = useState({ w: screen.width, h: screen.height });

  const center = project(CITY_CENTER.latitude, CITY_CENTER.longitude);
  const visibleMidY = topInset + (size.h - topInset - bottomInset) / 2;
  const ox = useSharedValue(size.w / 2 - center.x);
  const oy = useSharedValue(visibleMidY - center.y);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);

  const clampX = (v: number) => {
    'worklet';
    return Math.min(0, Math.max(v, size.w - W));
  };
  const clampY = (v: number) => {
    'worklet';
    return Math.min(0, Math.max(v, size.h - H));
  };

  useEffect(() => {
    const c = courts.find((x) => x.id === selectedId);
    if (!c) return;
    const p = project(c.coordinate.latitude, c.coordinate.longitude);
    ox.set(withSpring(clampX(size.w / 2 - p.x), spring.gentle));
    oy.set(withSpring(clampY(visibleMidY - p.y), spring.gentle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const labels = Array.from(
    new Map(allCourts.map((c) => [c.neighborhood, project(c.coordinate.latitude, c.coordinate.longitude)])),
  ).map(([name, p]) => ({ name: name.toUpperCase(), x: p.x, y: p.y + 26 }));

  const pinPoints = courts.map((c) => ({ id: c.id, ...project(c.coordinate.latitude, c.coordinate.longitude) }));

  const pan = usePanGesture({
    onBegin: () => {
      'worklet';
      sx.set(ox.get());
      sy.set(oy.get());
    },
    onUpdate: (e) => {
      'worklet';
      ox.set(clampX(sx.get() + e.translationX));
      oy.set(clampY(sy.get() + e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      ox.set(withDecay({ velocity: e.velocityX, clamp: [size.w - W, 0], deceleration: 0.995 }));
      oy.set(withDecay({ velocity: e.velocityY, clamp: [size.h - H, 0], deceleration: 0.995 }));
    },
  });

  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      // the detector wraps the (translated) world layer, so e.x / e.y are already world coordinates
      const wx = e.x;
      const wy = e.y;
      let hit: string | null = null;
      let best = 34;
      for (const p of pinPoints) {
        // pins are anchored at their bottom-centre; their body sits ~20px above
        const d = Math.hypot(p.x - wx, p.y - 20 - wy);
        if (d < best) {
          best = d;
          hit = p.id;
        }
      }
      scheduleOnRN(onSelect, hit);
    },
  });

  const gesture = useSimultaneousGestures(pan, tap);
  const world = useAnimatedStyle(() => ({ transform: [{ translateX: ox.get() }, { translateY: oy.get() }] }));

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.mapLand, overflow: 'hidden' }]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ width: W, height: H }, world]}>
          <CityArt colors={colors} dark={scheme === 'dark'} labels={labels} />
          {courts.map((c) => {
            const p = project(c.coordinate.latitude, c.coordinate.longitude);
            const sel = c.id === selectedId;
            return (
              <View
                key={c.id}
                pointerEvents="none"
                style={[styles.pin, { left: p.x - 60, top: p.y - 40, zIndex: sel ? 10 : 1 }]}>
                <CourtPin court={c} selected={sel} />
              </View>
            );
          })}
          <View pointerEvents="none" style={[styles.me, { left: center.x - 11, top: center.y - 11 }]}>
            <View style={styles.meHalo} />
            <View style={styles.meDot} />
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function CityArt({
  colors,
  dark,
  labels,
}: {
  colors: ReturnType<typeof useTheme>['colors'];
  dark: boolean;
  labels: { name: string; x: number; y: number }[];
}) {
  const label = dark ? '#58625C' : '#8E958F';
  const minor = dark ? '#1C2420' : '#F9F8F3';
  const streets = [];
  for (let i = -6; i < 26; i++) {
    streets.push(<Line key={`v${i}`} x1={i * 46} y1={-200} x2={i * 46 + 110} y2={H + 200} stroke={minor} strokeWidth={4} />);
    streets.push(<Line key={`h${i}`} x1={-200} y1={i * 44} x2={W + 200} y2={i * 44 - 70} stroke={minor} strokeWidth={4} />);
  }
  const fontFamily = (font('700').fontFamily as string) ?? 'Inter';
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Rect width={W} height={H} fill={colors.mapLand} />
      <G>{streets}</G>
      {/* major avenues */}
      <Path d={`M -20 610 C 300 580, 620 660, ${W + 20} 590`} stroke={colors.mapRoad} strokeWidth={12} fill="none" />
      <Path d={`M 640 -20 C 610 300, 700 700, 600 ${H + 20}`} stroke={colors.mapRoad} strokeWidth={11} fill="none" />
      <Path d={`M -20 420 L ${W + 20} 360`} stroke={colors.mapRoad} strokeWidth={9} fill="none" />
      {/* parks */}
      <Path d="M 250 560 L 520 545 L 524 590 L 254 606 Z" fill={colors.mapPark} />
      <Path d="M 520 548 L 590 544 L 592 562 L 522 567 Z" fill={colors.mapPark} />
      <Path d="M 700 760 Q 760 740 800 780 Q 820 840 750 860 Q 690 850 700 760 Z" fill={colors.mapPark} />
      <Path d="M 120 380 Q 220 350 270 410 Q 285 470 200 485 Q 110 475 120 380 Z" fill={colors.mapPark} />
      <Path d="M 380 900 Q 470 870 520 930 Q 530 990 450 1000 Q 370 990 380 900 Z" fill={colors.mapPark} />
      {/* water */}
      <Path d={`M 0 0 L ${W} 0 L ${W} 300 C 900 340, 760 220, 600 250 C 430 280, 300 200, 0 240 Z`} fill={colors.mapWater} />
      <Path d={`M 0 240 L 0 ${H} L 80 ${H} C 110 900, 60 600, 100 240 Z`} fill={colors.mapWater} />
      <Circle cx={330} cy={590} r={13} fill={colors.mapWater} />
      {/* labels come from the data, so they always sit beside their courts */}
      <G fill={label} fontFamily={fontFamily} fontWeight="700" fontSize={10} letterSpacing={1.2}>
        {labels.map((l) => (
          <SvgText key={l.name} x={l.x} y={l.y} textAnchor="middle">
            {l.name}
          </SvgText>
        ))}
      </G>
      <SvgText x={760} y={160} fill={dark ? '#2C4A63' : '#8DB3D3'} fontFamily={fontFamily} fontWeight="700" fontSize={13} letterSpacing={3}>
        THE BAY
      </SvgText>
    </Svg>
  );
}

const styles = StyleSheet.create({
  pin: { position: 'absolute', width: 120, height: 40, alignItems: 'center', justifyContent: 'flex-end' },
  me: { position: 'absolute', width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  meHalo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(61,107,224,0.18)',
  },
  meDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#3D6BE0',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
  },
});
