import { useId } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';

import type { Surface } from '@/data/types';

/**
 * Illustrated top-down court, drawn in SVG so it is crisp at any size, themable,
 * and costs no network requests. Each surface gets its own palette.
 */
const palettes: Record<Surface, { out: string; inner: string; stripe: string }> = {
  hard: { out: '#2A4A9E', inner: '#3D6BE0', stripe: '#3A64D2' },
  clay: { out: '#A94B27', inner: '#D7683A', stripe: '#CC6134' },
  grass: { out: '#357A3D', inner: '#4D9A54', stripe: '#46904D' },
};

type Props = {
  surface: Surface;
  style?: StyleProp<ViewStyle>;
  /** Rotate the court for a more dynamic composition. */
  tilt?: number;
  ball?: boolean;
};

export function CourtArt({ surface, style, tilt = -14, ball = true }: Props) {
  const p = palettes[surface];
  const uid = useId().replace(/:/g, '');
  const light = `light${uid}`;
  const stripes = `stripes${uid}`;

  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" style={style}>
      <Defs>
        <LinearGradient id={light} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </LinearGradient>
        <Pattern id={stripes} width="28" height="260" patternUnits="userSpaceOnUse">
          <Rect width="14" height="260" fill={p.stripe} />
        </Pattern>
      </Defs>

      <Rect width="400" height="260" fill={p.out} />

      <G transform={`rotate(${tilt} 200 130) scale(1.12) translate(-21 -14)`}>
        {/* soft drop shadow under the playing surface */}
        <Rect x="58" y="72" width="290" height="134" rx="3" fill="#000" opacity="0.18" />
        <Rect x="55" y="63" width="290" height="134" rx="2" fill={p.inner} />
        {surface === 'grass' ? <Rect x="55" y="63" width="290" height="134" fill={`url(#${stripes})`} /> : null}

        <G stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeOpacity="0.95">
          {/* doubles box */}
          <Rect x="55" y="63" width="290" height="134" />
          {/* singles sidelines */}
          <Line x1="55" y1="80" x2="345" y2="80" />
          <Line x1="55" y1="180" x2="345" y2="180" />
          {/* service lines */}
          <Line x1="122" y1="80" x2="122" y2="180" />
          <Line x1="278" y1="80" x2="278" y2="180" />
          {/* centre service line */}
          <Line x1="122" y1="130" x2="278" y2="130" />
          {/* centre marks */}
          <Line x1="55" y1="130" x2="62" y2="130" />
          <Line x1="338" y1="130" x2="345" y2="130" />
        </G>

        {/* net */}
        <Line x1="200" y1="56" x2="200" y2="204" stroke="#0D1311" strokeOpacity="0.35" strokeWidth="6" />
        <Line x1="200" y1="56" x2="200" y2="204" stroke="#FFFFFF" strokeWidth="2" />
        <Circle cx="200" cy="54" r="3.5" fill="#E9ECE6" />
        <Circle cx="200" cy="206" r="3.5" fill="#E9ECE6" />

        {ball ? (
          <G transform="translate(292 104)">
            <Ellipse cx="4" cy="12" rx="9" ry="3.5" fill="#000" opacity="0.22" />
            <Circle r="9" fill="#D9F24A" />
            <Path d="M-8 -3 C -2 -1, -2 5, -4 8" stroke="#FFFFFF" strokeWidth="1.6" fill="none" />
            <Path d="M8 3 C 2 1, 2 -5, 4 -8" stroke="#FFFFFF" strokeWidth="1.6" fill="none" />
          </G>
        ) : null}
      </G>

      <Rect width="400" height="260" fill={`url(#${light})`} />
    </Svg>
  );
}
