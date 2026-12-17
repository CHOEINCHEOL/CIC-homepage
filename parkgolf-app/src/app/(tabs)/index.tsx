import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, PrimaryButton, Row, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKo, toDateKey } from '@/lib/date';
import { useParkContent } from '@/store/park-content';
import { useReservations } from '@/store/reservations';

export default function HomeScreen() {
  const theme = useTheme();
  const { facility, courses, notices } = useParkContent();
  const { reservations } = useReservations();
  const today = new Date();
  const todayKey = toDateKey(today);
  const closedToday = today.getDay() === facility.closedWeekday;
  const next = [...reservations]
    .filter((r) => r.date >= todayKey)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

  return (
    <Screen title={facility.name} subtitle={formatDateKo(todayKey)}>
      <Card style={{ backgroundColor: closedToday ? theme.backgroundSelected : theme.primarySoft }}>
        <ThemedText type="smallBold" style={{ color: closedToday ? theme.textSecondary : theme.primary }}>
          {closedToday ? '오늘은 휴장일' : '오늘 정상 운영'}
        </ThemedText>
        <ThemedText style={{ fontSize: 22, lineHeight: 30, fontWeight: 700 }}>
          {facility.openTime} ~ {facility.closeTime}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {facility.closedNote}
        </ThemedText>
      </Card>

      {next ? (
        <Card>
          <SectionTitle>다가오는 내 예약</SectionTitle>
          <ThemedText style={{ fontWeight: 700 }}>
            {formatDateKo(next.date)} {next.time}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {courses.find((c) => c.id === next.courseId)?.name} · {next.players}명
          </ThemedText>
        </Card>
      ) : null}

      <PrimaryButton label="티타임 예약하기" onPress={() => router.navigate('/reserve')} />

      <Card>
        <SectionTitle>공지사항</SectionTitle>
        {notices.map((n) => (
          <View key={n.id} style={{ gap: 2, paddingVertical: Spacing.one }}>
            <ThemedText type="smallBold">{n.title}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {n.date} · {n.body}
            </ThemedText>
            {n.photoUri ? (
              <Image source={{ uri: n.photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} contentFit="cover" />
            ) : null}
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle>이용요금 (1인 1회)</SectionTitle>
        {facility.fees.map((f) => (
          <Row key={f.label} label={f.label} value={f.price} />
        ))}
      </Card>

      <Card>
        <SectionTitle>오시는 길·문의</SectionTitle>
        <Row label="주소" value={facility.address} />
        <Row label="전화" value={facility.phone} />
      </Card>

      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        화면의 시설·요금·공지 정보는 개발용 예시 데이터입니다.
      </ThemedText>

      <Link href="/admin" asChild>
        <Pressable accessibilityRole="button" style={{ alignSelf: 'center', padding: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
            관리자
          </ThemedText>
        </Pressable>
      </Link>
    </Screen>
  );
}
