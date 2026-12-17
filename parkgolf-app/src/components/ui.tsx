import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** 탭 화면 공통 스크롤 컨테이너 (상단 제목 + 본문) */
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + BottomTabInset + Spacing.three;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Platform.OS === 'web' ? Spacing.six + Spacing.four : insets.top + Spacing.three,
          paddingBottom: Platform.OS === 'web' ? Spacing.five : bottom,
        },
      ]}>
      <View style={styles.inner}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
        <View style={{ gap: Spacing.three, marginTop: Spacing.three }}>{children}</View>
      </View>
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="smallBold" themeColor="textSecondary" style={{ marginBottom: Spacing.one }}>
      {children}
    </ThemedText>
  );
}

/** 선택형 칩 버튼 */
export function Chip({
  label,
  sublabel,
  selected,
  disabled,
  onPress,
  style,
}: {
  label: string;
  sublabel?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.primary : theme.background,
          borderColor: selected ? theme.primary : theme.border,
          opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
        },
        style,
      ]}>
      <ThemedText type="smallBold" style={{ color: selected ? theme.onPrimary : theme.text, textAlign: 'center' }}>
        {label}
      </ThemedText>
      {sublabel ? (
        <ThemedText
          style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', color: selected ? theme.onPrimary : theme.textSecondary }}>
          {sublabel}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  tone = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'danger';
}) {
  const theme = useTheme();
  const bg = tone === 'danger' ? theme.danger : theme.primary;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }]}>
      <ThemedText style={{ color: tone === 'danger' ? '#fff' : theme.onPrimary, fontWeight: 700, fontSize: 17 }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Spacing.three, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth },
  title: { fontSize: 28, lineHeight: 36, fontWeight: 700 },
  card: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  chip: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    minHeight: 48,
    justifyContent: 'center',
  },
  button: { borderRadius: 14, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
});
