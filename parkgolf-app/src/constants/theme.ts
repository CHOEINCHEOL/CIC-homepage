/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#11200c',
    background: '#f5f8f0',
    backgroundElement: '#ffffff',
    backgroundSelected: '#eaf2e3',
    textSecondary: '#38492f',
    primary: '#17612c',
    primarySoft: '#dcefdf',
    onPrimary: '#ffffff',
    danger: '#9c1418',
    dangerSoft: '#ffe2e2',
    warn: '#7a4304',
    warnSoft: '#ffefc8',
    border: '#b9cba6',
    header: '#0d3f1c',
    onHeader: '#ffffff',
  },
  dark: {
    text: '#ffffff',
    background: '#0f140e',
    backgroundElement: '#1a2118',
    backgroundSelected: '#232d20',
    textSecondary: '#d3e0cc',
    primary: '#5fc07a',
    primarySoft: '#1d3323',
    onPrimary: '#06210f',
    danger: '#ff8f8f',
    dangerSoft: '#3d1414',
    warn: '#ffd166',
    warnSoft: '#3a2a08',
    border: '#4a5c42',
    header: '#09220f',
    onHeader: '#ffffff',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
