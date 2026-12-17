import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Badge, CallButton, Card, LinkButton, PrimaryButton, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { seasonFor, statusAt } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKo, toDateKey } from '@/lib/date';
import { useParkContent } from '@/store/park-content';
import { useReservations } from '@/store/reservations';
import { useUiSettings } from '@/store/ui-settings';

export default function HomeScreen() {
  const theme = useTheme();
  const { facility, courses, notices } = useParkContent();
  const { reservations } = useReservations();
  const { largeText, setLargeText } = useUiSettings();
  const [showAll, setShowAll] = useState(false);

  // 1분마다 운영 상태 다시 계산
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const todayKey = toDateKey(now);
  const status = statusAt(facility, now, todayKey);
  const season = seasonFor(facility, now.getMonth() + 1);
  const sorted = [...notices].sort((a, b) => b.date.localeCompare(a.date));
  const shown = showAll ? sorted : sorted.slice(0, 2);
  const next = [...reservations]
    .filter((r) => r.date >= todayKey)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

  const statusTone = status.tone === 'open' ? 'primary' : status.tone === 'break' ? 'warn' : 'danger';

  return (
    <Screen title={facility.name} subtitle={formatDateKo(todayKey)}>
      <Card tone={statusTone}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          오늘 운영 안내
        </ThemedText>
        <ThemedText type="subtitle" style={{ color: status.tone === 'open' ? theme.primary : status.tone === 'break' ? theme.warn : theme.danger }}>
          {status.main}
        </ThemedText>
        <ThemedText>{status.desc}</ThemedText>
        {season ? (
          <ThemedText type="small" themeColor="textSecondary">
            {season.label}: {season.sessions.map((s) => `${s.start}~${s.end}`).join(', ')}
          </ThemedText>
        ) : null}
      </Card>

      <CallButton phone={facility.phone} label="전화 문의·예약" />

      {next ? (
        <Card>
          <ThemedText type="smallBold" themeColor="textSecondary">
            다가오는 내 예약
          </ThemedText>
          <ThemedText type="subtitle">
            {formatDateKo(next.date)} {next.time}
          </ThemedText>
          <ThemedText>
            {courses.find((c) => c.id === next.courseId)?.name} · {next.players}명
          </ThemedText>
        </Card>
      ) : null}

      <Card>
        <SectionTitle>📢 공지사항</SectionTitle>
        {shown.map((n, i) => (
          <View key={n.id} style={{ gap: Spacing.one, paddingTop: i ? Spacing.three : 0, borderTopWidth: i ? 1 : 0, borderTopColor: theme.border }}>
            <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge label={n.tag || '공지'} tone={n.warn ? 'warn' : 'primary'} />
              <ThemedText type="small" themeColor="textSecondary">
                {n.date}
              </ThemedText>
            </View>
            <ThemedText style={{ fontWeight: 800 }}>{n.title}</ThemedText>
            <ThemedText type="small">{n.body}</ThemedText>
            {n.photoUri ? (
              <Image source={{ uri: n.photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} contentFit="cover" />
            ) : null}
          </View>
        ))}
        {sorted.length > 2 ? (
          <PrimaryButton tone="ghost" label={showAll ? '공지 접기' : `공지 더 보기 (${sorted.length - 2}건)`} onPress={() => setShowAll(!showAll)} />
        ) : null}
      </Card>

      <Card>
        <SectionTitle>⚡ 바로 가기</SectionTitle>
        <PrimaryButton label="📝 점수표 적기" onPress={() => router.navigate('/score')} />
        <PrimaryButton tone="ghost" label="📞 예약 안내 보기" onPress={() => router.navigate('/reserve')} />
        <PrimaryButton tone="ghost" label="ℹ️ 요금·시간·오시는 길" onPress={() => router.navigate('/info')} />
        <LinkButton label="공유누리 공식 안내 열기" url={facility.officialUrl} />
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three }}>
          <View style={{ flex: 1 }}>
            <ThemedText style={{ fontWeight: 800 }}>글씨 크게 보기</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              다음에 열어도 그대로 유지됩니다.
            </ThemedText>
          </View>
          <Switch
            value={largeText}
            onValueChange={setLargeText}
            accessibilityLabel="글씨 크게 보기"
            trackColor={{ true: theme.primary, false: theme.border }}
          />
        </View>
      </Card>

      <Link href="/admin" asChild>
        <Pressable accessibilityRole="button" style={{ alignSelf: 'center', padding: Spacing.three }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
            관리자
          </ThemedText>
        </Pressable>
      </Link>
    </Screen>
  );
}
