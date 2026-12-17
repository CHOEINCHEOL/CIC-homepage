import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUiSettings } from '@/store/ui-settings';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

/** 어르신도 읽기 쉽도록 본문 20px 기준. '글씨 크게'를 켜면 1.2배. */
export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const { scale } = useUiSettings();
  const base: TextStyle = StyleSheet.flatten([styles[type], style]) ?? {};
  const sized =
    scale === 1
      ? null
      : {
          fontSize: base.fontSize ? Math.round(base.fontSize * scale) : undefined,
          lineHeight: base.lineHeight ? Math.round(base.lineHeight * scale) : undefined,
        };

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style, sized]} {...rest} />;
}

const styles = StyleSheet.create({
  small: { fontSize: 17, lineHeight: 25, fontWeight: 500 },
  smallBold: { fontSize: 17, lineHeight: 25, fontWeight: 700 },
  default: { fontSize: 20, lineHeight: 29, fontWeight: 500 },
  title: { fontSize: 30, lineHeight: 38, fontWeight: 800 },
  subtitle: { fontSize: 24, lineHeight: 32, fontWeight: 700 },
  link: { lineHeight: 30, fontSize: 17 },
  linkPrimary: { lineHeight: 30, fontSize: 17, color: '#17612c' },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 14,
  },
});
