import type { ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** 탭 화면 공통: 위쪽 녹색 제목 띠 + 본문 */
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + BottomTabInset + Spacing.three;
  const webTop = Platform.OS === 'web' ? 76 : 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? Spacing.five : bottom }}>
      <View style={{ backgroundColor: theme.header, paddingTop: insets.top + webTop + Spacing.three, paddingBottom: Spacing.four, alignItems: 'center' }}>
        <View style={[styles.inner, { paddingHorizontal: Spacing.three }]}>
          <ThemedText type="title" accessibilityRole="header" style={{ color: theme.onHeader }}>
            {title}
          </ThemedText>
          {subtitle ? <ThemedText style={{ color: theme.onHeader, opacity: 0.9, marginTop: 2 }}>{subtitle}</ThemedText> : null}
        </View>
      </View>
      <View style={{ alignItems: 'center', paddingHorizontal: Spacing.three }}>
        <View style={[styles.inner, { gap: Spacing.three, marginTop: Spacing.three }]}>{children}</View>
      </View>
    </ScrollView>
  );
}

export function Card({ children, style, tone }: { children: ReactNode; style?: ViewStyle; tone?: 'warn' | 'danger' | 'primary' }) {
  const theme = useTheme();
  const bg = tone === 'warn' ? theme.warnSoft : tone === 'danger' ? theme.dangerSoft : tone === 'primary' ? theme.primarySoft : theme.backgroundElement;
  return <View style={[styles.card, { backgroundColor: bg, borderColor: theme.border }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="subtitle" accessibilityRole="header" style={{ marginBottom: Spacing.one }}>
      {children}
    </ThemedText>
  );
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'warn' | 'danger' }) {
  const theme = useTheme();
  const map = {
    primary: [theme.primarySoft, theme.primary],
    warn: [theme.warnSoft, theme.warn],
    danger: [theme.dangerSoft, theme.danger],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 2 }}>
      <ThemedText type="smallBold" style={{ color: fg }}>
        {label}
      </ThemedText>
    </View>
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
  accessibilityLabel,
}: {
  label: string;
  sublabel?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.primary : theme.backgroundElement,
          borderColor: selected ? theme.primary : theme.border,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}>
      <ThemedText type="smallBold" style={{ color: selected ? theme.onPrimary : theme.text, textAlign: 'center' }}>
        {label}
      </ThemedText>
      {sublabel ? (
        <ThemedText style={{ fontSize: 14, lineHeight: 18, textAlign: 'center', color: selected ? theme.onPrimary : theme.textSecondary }}>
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
  tone?: 'primary' | 'danger' | 'ghost';
}) {
  const theme = useTheme();
  const bg = tone === 'danger' ? theme.danger : tone === 'ghost' ? theme.backgroundElement : theme.primary;
  const fg = tone === 'danger' ? '#fff' : tone === 'ghost' ? theme.primary : theme.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: tone === 'ghost' ? theme.primary : bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
      ]}>
      <ThemedText style={{ color: fg, fontWeight: 800, fontSize: 20, textAlign: 'center' }}>{label}</ThemedText>
    </Pressable>
  );
}

/** 전화 걸기 버튼 (번호를 글자로도 보여 줌) */
export function CallButton({ phone, label = '전화 걸기' }: { phone: string; label?: string }) {
  return <PrimaryButton label={`📞 ${label} ${phone}`} onPress={() => Linking.openURL(`tel:${phone.replace(/[^\d]/g, '')}`).catch(() => {})} />;
}

export function LinkButton({ label, url }: { label: string; url: string }) {
  return <PrimaryButton tone="ghost" label={label} onPress={() => Linking.openURL(url).catch(() => {})} />;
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

/** 제목 + 설명 목록 (안내 문구용) */
export function InfoList({ rows }: { rows: { label: string; body: string }[] }) {
  const theme = useTheme();
  return (
    <View>
      {rows.map((r, i) => (
        <View key={r.label + i} style={{ paddingVertical: Spacing.two, borderTopWidth: i ? 1 : 0, borderTopColor: theme.border, gap: 2 }}>
          <ThemedText type="smallBold" style={{ color: theme.primary }}>
            {r.label}
          </ThemedText>
          <ThemedText>{r.body}</ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth },
  card: { borderRadius: 20, padding: Spacing.three, gap: Spacing.two, borderWidth: 1 },
  chip: {
    borderWidth: 2,
    borderRadius: 14,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    minHeight: 52,
    justifyContent: 'center',
  },
  button: { borderRadius: 16, minHeight: 60, alignItems: 'center', justifyContent: 'center', borderWidth: 2, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three, paddingVertical: 4 },
});
