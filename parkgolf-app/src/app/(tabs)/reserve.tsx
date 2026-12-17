import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CallButton, Card, Chip, InfoList, PrimaryButton, Row, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { blockedReason, closedReason, teeTimes } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKo, isPast, nextDays, toDateKey, weekdayLabel } from '@/lib/date';
import { useParkContent } from '@/store/park-content';
import { useReservations } from '@/store/reservations';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function ReserveScreen() {
  const { facility } = useParkContent();
  const todayKey = toDateKey(new Date());
  const activeBlocks = facility.blocks.filter((b) => b.to >= todayKey);

  return (
    <Screen title="📞 예약 안내" subtitle="예약은 전화로 받습니다">
      <CallButton phone={facility.phone} label="전화 예약" />

      {activeBlocks.map((b) => (
        <Card key={b.id} tone="warn">
          <ThemedText style={{ fontWeight: 800 }}>⚠ 이 시간은 예약이 마감됩니다</ThemedText>
          <ThemedText type="subtitle">
            매주 {b.weekdays.map((w) => WEEKDAYS[w]).join('·')}요일 {b.start}~{b.end}
          </ThemedText>
          <ThemedText>
            {b.from.slice(5).replace('-', '월 ')}일부터 {b.to.slice(5).replace('-', '월 ')}일까지 {b.reason}이 있어 일반 예약을 받지 않습니다.
          </ThemedText>
        </Card>
      ))}

      <Card>
        <SectionTitle>예약 안내</SectionTitle>
        <InfoList rows={facility.bookingRules} />
      </Card>

      <Card>
        <SectionTitle>📋 예약하고 오시면</SectionTitle>
        {['전화로 날짜와 인원을 말씀해 주세요.', '오시는 날 안내소에서 카드로 요금을 내고 들어가세요.', '할인을 받으시려면 신분증 원본을 꼭 챙겨 오세요.'].map((t, i) => (
          <View key={t} style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' }}>
            <StepNo n={i + 1} />
            <ThemedText style={{ flex: 1 }}>{t}</ThemedText>
          </View>
        ))}
      </Card>

      {facility.onlineBooking ? (
        <OnlineBooking />
      ) : (
        <Card>
          <ThemedText type="smallBold" themeColor="textSecondary">
            앱으로 예약하기는 준비 중입니다. 지금은 전화로 예약해 주세요.
          </ThemedText>
        </Card>
      )}
    </Screen>
  );
}

function StepNo({ n }: { n: number }) {
  const theme = useTheme();
  return (
    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }}>
      <ThemedText style={{ color: theme.onPrimary, fontWeight: 800 }}>{n}</ThemedText>
    </View>
  );
}

/** 앱 안 온라인 예약 (관리자 메뉴에서 켰을 때만 보임) */
function OnlineBooking() {
  const theme = useTheme();
  const { facility, courses } = useParkContent();
  const { reservations, remaining, reserve, cancel, loadDate } = useReservations();

  const days = nextDays(7);
  const firstOpen = days.find((d) => !closedReason(facility, toDateKey(d))) ?? days[0];

  const [date, setDate] = useState(toDateKey(firstOpen));
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const [time, setTime] = useState<string | null>(null);
  const [players, setPlayers] = useState(Math.min(2, facility.maxPerSlot));
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // 날짜를 바꾸면 서버에서 시간대별 남은 자리를 다시 불러옴
  useEffect(() => {
    loadDate(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  const times = teeTimes(facility, date);
  const left = time && course ? remaining(date, course.id, time) : 0;
  const mine = [...reservations].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const pick = (fn: () => void) => {
    fn();
    setMessage(null);
  };

  const submit = async () => {
    if (!time || !course || busy) return;
    setBusy(true);
    const result = await reserve({ date, courseId: course.id, time, players });
    setBusy(false);
    if (typeof result === 'string') return setMessage({ tone: 'error', text: result });
    setMessage({ tone: 'ok', text: `예약되었습니다. 예약번호 ${result.id.slice(0, 8).toUpperCase()}` });
    setTime(null);
  };

  if (!course) return null;

  return (
    <>
      <Card>
        <SectionTitle>📱 앱으로 예약하기</SectionTitle>
        <ThemedText type="small" themeColor="textSecondary">
          오늘부터 7일 · 1조 최대 {facility.maxPerSlot}명
        </ThemedText>

        <ThemedText type="smallBold">1. 날짜</ThemedText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {days.map((d) => {
            const key = toDateKey(d);
            const closed = closedReason(facility, key);
            return (
              <Chip
                key={key}
                label={`${d.getMonth() + 1}/${d.getDate()}`}
                sublabel={closed ? '휴장' : weekdayLabel(d)}
                selected={key === date}
                disabled={!!closed}
                accessibilityLabel={`${formatDateKo(key)}${closed ? ` 휴장: ${closed}` : ''}`}
                onPress={() => pick(() => { setDate(key); setTime(null); })}
                style={{ minWidth: 72 }}
              />
            );
          })}
        </View>

        <ThemedText type="smallBold">2. 코스</ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {courses.map((c) => (
            <Chip key={c.id} label={c.name} selected={c.id === course.id} onPress={() => pick(() => { setCourseId(c.id); setTime(null); })} style={{ flex: 1 }} />
          ))}
        </View>

        <ThemedText type="smallBold">3. 출발 시간 (남은 자리)</ThemedText>
        {times.length === 0 ? <ThemedText themeColor="textSecondary">이 날은 예약할 수 있는 시간이 없습니다.</ThemedText> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {times.map((t) => {
            const r = remaining(date, course.id, t);
            const past = isPast(date, t);
            const blocked = blockedReason(facility, date, t);
            return (
              <Chip
                key={t}
                label={t}
                sublabel={past ? '지남' : blocked ? '마감' : r === 0 ? '만석' : `${r}자리`}
                selected={t === time}
                disabled={past || !!blocked || r === 0}
                accessibilityLabel={`${t} ${blocked ? `마감 (${blocked})` : `${r}자리 남음`}`}
                onPress={() => pick(() => { setTime(t); setPlayers((p) => Math.max(1, Math.min(p, r))); })}
                style={{ width: 84, paddingHorizontal: Spacing.one }}
              />
            );
          })}
        </View>

        <ThemedText type="smallBold">4. 인원</ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {Array.from({ length: facility.maxPerSlot }, (_, i) => i + 1).map((n) => (
            <Chip key={n} label={`${n}명`} selected={n === players} disabled={!!time && n > left} onPress={() => pick(() => setPlayers(n))} style={{ flex: 1 }} />
          ))}
        </View>

        <View style={{ marginTop: Spacing.two }}>
          <Row label="날짜" value={formatDateKo(date)} />
          <Row label="코스" value={course.name} />
          <Row label="시간" value={time ?? '선택해 주세요'} />
          <Row label="인원" value={`${players}명`} />
        </View>
        {message ? (
          <ThemedText style={{ fontWeight: 800, color: message.tone === 'error' ? theme.danger : theme.primary }}>{message.text}</ThemedText>
        ) : null}
        <PrimaryButton label={busy ? '예약하는 중…' : '예약하기'} onPress={submit} disabled={!time || busy} />
        <ThemedText type="small" themeColor="textSecondary">
          요금은 오시는 날 안내소에서 카드로 냅니다.
        </ThemedText>
      </Card>

      <Card>
        <SectionTitle>내 예약 ({mine.length}건)</SectionTitle>
        {mine.length === 0 ? <ThemedText themeColor="textSecondary">예약 내역이 없습니다.</ThemedText> : null}
        {mine.map((r) => {
          const past = isPast(r.date, r.time);
          return (
            <View key={r.id} style={{ gap: Spacing.one, paddingTop: Spacing.two, borderTopWidth: 1, borderTopColor: theme.border }}>
              <ThemedText style={{ fontWeight: 800 }}>
                {formatDateKo(r.date)} {r.time}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {courses.find((c) => c.id === r.courseId)?.name ?? r.courseId} · {r.players}명 · 예약번호 {r.id.slice(0, 8).toUpperCase()}
              </ThemedText>
              {past ? (
                <ThemedText type="smallBold" themeColor="textSecondary">이용 완료</ThemedText>
              ) : confirmId === r.id ? (
                <View style={{ gap: Spacing.two }}>
                  <PrimaryButton
                    tone="danger"
                    label="예약 취소 확정"
                    onPress={async () => {
                      const err = await cancel(r.id);
                      setConfirmId(null);
                      if (err) setMessage({ tone: 'error', text: err });
                    }}
                  />
                  <PrimaryButton tone="ghost" label="돌아가기" onPress={() => setConfirmId(null)} />
                </View>
              ) : (
                <PrimaryButton tone="ghost" label="예약 취소" onPress={() => setConfirmId(r.id)} />
              )}
            </View>
          );
        })}
      </Card>
    </>
  );
}
