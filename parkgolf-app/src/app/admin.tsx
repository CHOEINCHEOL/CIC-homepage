import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { Card, Chip, PrimaryButton, SectionTitle } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { ParkContent } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKo } from '@/lib/date';
import { ADMIN_EMAIL, serverMode } from '@/lib/supabase';
import { validateContent } from '@/lib/validate-content';
import { useParkContent } from '@/store/park-content';
import { useReservations, type Reservation } from '@/store/reservations';

const TABS = [
  { key: 'facility', label: '기본정보' },
  { key: 'hours', label: '운영시간·휴장' },
  { key: 'fees', label: '요금' },
  { key: 'notices', label: '공지' },
  { key: 'courses', label: '코스' },
  { key: 'bookings', label: '예약 현황' },
  { key: 'security', label: '암호' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export default function AdminScreen() {
  const { adminUnlocked, source } = useParkContent();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}
      keyboardShouldPersistTaps="handled">
      <View style={[styles.inner, { gap: Spacing.three }]}>
        <ModeBanner />
        {adminUnlocked ? <AdminEditor key={source} /> : <PasswordGate />}
      </View>
    </ScrollView>
  );
}

function ModeBanner() {
  const { source } = useParkContent();
  const text = {
    server: '서버 연결됨 · 저장하면 모든 이용자 화면에 반영됩니다.',
    loading: '서버에서 내용을 불러오는 중입니다…',
    offline: '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요. (저장 불가)',
    local: '기기 안 모드 · 서버가 설정되지 않아 이 기기에서만 반영됩니다.',
  }[source];
  return (
    <Card tone={source === 'server' ? 'primary' : source === 'offline' ? 'danger' : 'warn'}>
      <ThemedText type="smallBold">{text}</ThemedText>
    </Card>
  );
}

/** 관리자 메뉴는 누구나 볼 수 있지만, 암호를 맞혀야 들어감 */
function PasswordGate() {
  const { unlockAdmin } = useParkContent();
  const theme = useTheme();
  const needEmail = serverMode && !ADMIN_EMAIL;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    const err = await unlockAdmin(password, needEmail ? email : undefined);
    setBusy(false);
    setError(err);
    if (err) setPassword('');
  };

  return (
    <Card style={{ gap: Spacing.three }}>
      <SectionTitle>🔒 관리자 확인</SectionTitle>
      <ThemedText>시설 운영자만 들어갈 수 있습니다. 관리자 암호를 입력해 주세요.</ThemedText>
      {!serverMode ? (
        <ThemedText type="small" themeColor="textSecondary">
          기기 안 모드의 개발용 초기 암호: 0000
        </ThemedText>
      ) : null}
      {needEmail ? (
        <Field label="관리자 이메일" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      ) : null}
      <Field
        label="암호"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        keyboardType={serverMode ? 'default' : 'number-pad'}
        onSubmitEditing={submit}
        accessibilityLabel="관리자 암호"
      />
      {error ? (
        <ThemedText type="smallBold" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : null}
      <PrimaryButton label={busy ? '확인 중…' : '들어가기'} onPress={submit} disabled={busy || password.length < 4 || (needEmail && !email)} />
    </Card>
  );
}

function AdminEditor() {
  const { facility, courses, notices, publish, lockAdmin } = useParkContent();
  const theme = useTheme();
  const [tab, setTab] = useState<TabKey>('facility');
  const [draft, setDraft] = useState<ParkContent>({ facility, courses, notices });
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; lines: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify({ facility, courses, notices });
  const editing = tab !== 'security' && tab !== 'bookings';

  const update = (fn: (d: ParkContent) => ParkContent) => {
    setDraft((d) => fn(d));
    setStatus(null);
  };

  const save = async () => {
    const errors = validateContent(draft);
    if (errors.length) return setStatus({ tone: 'error', lines: errors });
    setBusy(true);
    const err = await publish(draft);
    setBusy(false);
    setStatus(
      err
        ? { tone: 'error', lines: [`저장하지 못했습니다: ${err}`] }
        : { tone: 'ok', lines: [serverMode ? '저장했습니다. 모든 이용자 화면에 반영됩니다.' : '저장했습니다. (이 기기에만 반영)'] },
    );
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
      {tab === 'bookings' && <BookingsView />}
      {tab === 'security' && <PinEditor />}

      {editing ? (
        <>
          {status ? (
            <Card tone={status.tone === 'ok' ? 'primary' : 'danger'}>
              {status.lines.map((l) => (
                <ThemedText key={l} type="smallBold" style={{ color: status.tone === 'ok' ? theme.primary : theme.danger }}>
                  {l}
                </ThemedText>
              ))}
            </Card>
          ) : null}
          <PrimaryButton label={busy ? '저장 중…' : dirty ? '저장하고 게시하기' : '변경사항 없음'} onPress={save} disabled={!dirty || busy} />
          <PrimaryButton
            label="수정 취소 (마지막 저장 상태로)"
            tone="ghost"
            disabled={!dirty || busy}
            onPress={() => {
              setDraft({ facility, courses, notices });
              setStatus(null);
            }}
          />
        </>
      ) : null}

      <Chip
        label="관리자 메뉴 잠그고 나가기"
        onPress={async () => {
          await lockAdmin();
          router.back();
        }}
      />
    </View>
  );
}

/** 관리자: 오늘 이후 전체 예약 (서버 모드에서는 모든 이용자 예약) */
function BookingsView() {
  const theme = useTheme();
  const { courses } = useParkContent();
  const { loadAll, cancel } = useReservations();
  const [rows, setRows] = useState<Reservation[] | string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const refresh = () => loadAll().then(setRows);
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (rows === null) return <ThemedText themeColor="textSecondary">불러오는 중…</ThemedText>;
  if (typeof rows === 'string') return <ThemedText style={{ color: theme.danger }}>{rows}</ThemedText>;

  const total = rows.reduce((s, r) => s + r.players, 0);
  return (
    <Card>
      <SectionTitle>예약 현황 (오늘 이후 {rows.length}건 · {total}명)</SectionTitle>
      <PrimaryButton tone="ghost" label="새로고침" onPress={refresh} />
      {rows.length === 0 ? <ThemedText themeColor="textSecondary">예약이 없습니다.</ThemedText> : null}
      {rows.map((r) => (
        <View key={r.id} style={{ paddingTop: Spacing.two, borderTopWidth: 1, borderTopColor: theme.border, gap: Spacing.one }}>
          <ThemedText style={{ fontWeight: 800 }}>
            {formatDateKo(r.date)} {r.time} · {courses.find((c) => c.id === r.courseId)?.name ?? r.courseId} · {r.players}명
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            예약번호 {r.id.slice(0, 8).toUpperCase()}
          </ThemedText>
          {confirmId === r.id ? (
            <View style={{ flexDirection: 'row', gap: Spacing.two }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  tone="danger"
                  label="취소 확정"
                  onPress={async () => {
                    await cancel(r.id);
                    setConfirmId(null);
                    refresh();
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton tone="ghost" label="돌아가기" onPress={() => setConfirmId(null)} />
              </View>
            </View>
          ) : (
            <Chip label="이 예약 취소" onPress={() => setConfirmId(r.id)} />
          )}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth },
});
