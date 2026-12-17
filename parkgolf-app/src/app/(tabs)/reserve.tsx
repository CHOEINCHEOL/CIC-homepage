import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Chip, PrimaryButton, Row, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { teeTimes } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKo, isPast, nextDays, toDateKey, weekdayLabel } from '@/lib/date';
import { useParkContent } from '@/store/park-content';
import { useReservations } from '@/store/reservations';

/** 오늘 포함 예약 가능 일수 (예시 규칙) */
const BOOKING_DAYS = 7;

export default function ReserveScreen() {
  const theme = useTheme();
  const { facility, courses } = useParkContent();
  const { remaining, reserve } = useReservations();

  const days = nextDays(BOOKING_DAYS);
  const firstOpen = days.find((d) => d.getDay() !== facility.closedWeekday) ?? days[0];

  const [date, setDate] = useState(toDateKey(firstOpen));
  const [courseId, setCourseId] = useState(courses[0].id);
  const [time, setTime] = useState<string | null>(null);
  const [players, setPlayers] = useState(2);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const times = teeTimes(facility);
  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  const left = time ? remaining(date, courseId, time) : 0;

  const pick = (fn: () => void) => {
    fn();
    setMessage(null);
  };

  const submit = () => {
    if (!time) return;
    const result = reserve({ date, courseId: course.id, time, players });
    if (typeof result === 'string') {
      setMessage({ tone: 'error', text: result });
      return;
    }
    setMessage({ tone: 'ok', text: `예약 완료 (예약번호 ${result.id})` });
    setTime(null);
    router.navigate('/my');
  };

  return (
    <Screen title="티타임 예약" subtitle={`오늘부터 ${BOOKING_DAYS}일 이내 · 1조 최대 ${facility.maxPerSlot}명`}>
      <View>
        <SectionTitle>1. 날짜</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {days.map((d) => {
            const key = toDateKey(d);
            const closed = d.getDay() === facility.closedWeekday;
            return (
              <Chip
                key={key}
                label={`${d.getMonth() + 1}/${d.getDate()}`}
                sublabel={closed ? '휴장' : weekdayLabel(d)}
                selected={key === date}
                disabled={closed}
                onPress={() => pick(() => { setDate(key); setTime(null); })}
                style={{ minWidth: 64 }}
              />
            );
          })}
        </View>
      </View>

      <View>
        <SectionTitle>2. 코스</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {courses.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              selected={c.id === courseId}
              onPress={() => pick(() => { setCourseId(c.id); setTime(null); })}
              style={{ minWidth: 80 }}
            />
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.one }}>
          {course.description}
        </ThemedText>
      </View>

      <View>
        <SectionTitle>3. 출발 시간 (남은 자리)</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {times.map((t) => {
            const r = remaining(date, courseId, t);
            const past = isPast(date, t);
            return (
              <Chip
                key={t}
                label={t}
                sublabel={past ? '마감' : r === 0 ? '만석' : `${r}자리`}
                selected={t === time}
                disabled={past || r === 0}
                onPress={() => pick(() => { setTime(t); setPlayers((p) => Math.min(p, r)); })}
                style={{ width: 76, paddingHorizontal: Spacing.one }}
              />
            );
          })}
        </View>
      </View>

      <View>
        <SectionTitle>4. 인원</SectionTitle>
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {Array.from({ length: facility.maxPerSlot }, (_, i) => i + 1).map((n) => (
            <Chip
              key={n}
              label={`${n}명`}
              selected={n === players}
              disabled={!!time && n > left}
              onPress={() => pick(() => setPlayers(n))}
              style={{ flex: 1 }}
            />
          ))}
        </View>
      </View>

      <Card>
        <SectionTitle>예약 내용 확인</SectionTitle>
        <Row label="날짜" value={formatDateKo(date)} />
        <Row label="코스" value={course.name} />
        <Row label="시간" value={time ?? '선택해 주세요'} />
        <Row label="인원" value={`${players}명`} />
      </Card>

      {message ? (
        <ThemedText type="smallBold" style={{ color: message.tone === 'error' ? theme.danger : theme.primary }}>
          {message.text}
        </ThemedText>
      ) : null}

      <PrimaryButton label="예약하기" onPress={submit} disabled={!time} />
    </Screen>
  );
}
