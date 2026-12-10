import { Text as RNText, type TextProps } from 'react-native';

import { type ColorTokens, type TypeVariant, type as typeScale, useTheme } from '@/theme';

type Props = TextProps & {
  variant?: TypeVariant;
  color?: keyof ColorTokens | (string & {});
  align?: 'left' | 'center' | 'right';
};

export function Text({ variant = 'body', color = 'foreground', align, style, ...rest }: Props) {
  const { colors } = useTheme();
  const resolved = color in colors ? colors[color as keyof ColorTokens] : color;
  return (
    <RNText
      {...rest}
      style={[typeScale[variant], { color: resolved, textAlign: align }, style]}
      maxFontSizeMultiplier={1.4}
    />
  );
}
