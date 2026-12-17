import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CoursesEditor,
  FacilityEditor,
  FeesEditor,
  HoursEditor,
  NoticesEditor,
  PinEditor,
} from '@/components/admin/sections';
import { Field } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, PrimaryButton } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { ParkContent } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { validateContent } from '@/lib/validate-content';
import { useParkContent } from '@/store/park-content';

const TABS = [
  { key: 'facility', label: '기본정보' },
  { key: 'hours', label: '운영시간·휴장' },
  { key: 'fees', label: '요금' },
  { key: 'notices', label: '공지' },
  { key: 'courses', label: '코스' },
  { key: 'security', label: '보안' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export default function AdminScreen() {
  const content = useParkContent();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.inner}>{content.adminUnlocked ? <AdminEditor /> : <PinGate />}</View>
    </ScrollView>
  );
}

function PinGate() {
  const { unlockAdmin } = useParkContent();
  const theme = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const submit = () => {
    const ok = unlockAdmin(pin);
    setError(!ok);
    if (!ok) setPin('');
  };

  return (
    <Card style={{ gap: Spacing.three }}>
      <ThemedText style={{ fontSize: 20, fontWeight: 700 }}>관리자 확인</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        시설 운영자만 들어갈 수 있습니다. 관리자 PIN을 입력해 주세요. (개발용 초기 PIN: 0000)
      </ThemedText>
      <Field
        label="PIN"
        value={pin}
        onChangeText={setPin}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={8}
        onSubmitEditing={submit}
        accessibilityLabel="관리자 PIN"
      />
      {error ? (
        <ThemedText type="smallBold" style={{ color: theme.danger }}>
          PIN이 맞지 않습니다.
        </ThemedText>
      ) : null}
      <PrimaryButton label="들어가기" onPress={submit} disabled={pin.length < 4} />
    </Card>
  );
}

function AdminEditor() {
  const { facility, courses, notices, publish, lockAdmin } = useParkContent();
  const theme = useTheme();
  const [tab, setTab] = useState<TabKey>('facility');
  const [draft, setDraft] = useState<ParkContent>({ facility, courses, notices });
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; lines: string[] } | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify({ facility, courses, notices });

  const update = (fn: (d: ParkContent) => ParkContent) => {
    setDraft((d) => fn(d));
    setStatus(null);
  };

  const save = () => {
    const errors = validateContent(draft);
    if (errors.length) {
      setStatus({ tone: 'error', lines: errors });
      return;
    }
    publish(draft);
    setStatus({ tone: 'ok', lines: ['저장했습니다. 이용자 화면에 바로 반영됩니다.'] });
  };

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        {TABS.map((t) => (
          <Chip key={t.key} label={t.label} selected={t.key === tab} onPress={() => setTab(t.key)} />
        ))}
      </View>

      {tab === 'facility' && <FacilityEditor draft={draft} update={update} />}
      {tab === 'hours' && <HoursEditor draft={draft} update={update} />}
      {tab === 'fees' && <FeesEditor draft={draft} update={update} />}
      {tab === 'notices' && <NoticesEditor draft={draft} update={update} />}
      {tab === 'courses' && <CoursesEditor draft={draft} update={update} />}
      {tab === 'security' && <PinEditor />}

      {tab !== 'security' ? (
        <>
          {status ? (
            <Card style={{ backgroundColor: status.tone === 'ok' ? theme.primarySoft : theme.backgroundSelected }}>
              {status.lines.map((l) => (
                <ThemedText key={l} type="smallBold" style={{ color: status.tone === 'ok' ? theme.primary : theme.danger }}>
                  {l}
                </ThemedText>
              ))}
            </Card>
          ) : null}
          <PrimaryButton label={dirty ? '저장하고 게시하기' : '변경사항 없음'} onPress={save} disabled={!dirty} />
          <PrimaryButton
            label="수정 취소 (마지막 저장 상태로)"
            tone="danger"
            disabled={!dirty}
            onPress={() => {
              setDraft({ facility, courses, notices });
              setStatus(null);
            }}
          />
        </>
      ) : null}

      <Chip
        label="관리자 메뉴 잠그고 나가기"
        onPress={() => {
          lockAdmin();
          router.back();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth },
});
