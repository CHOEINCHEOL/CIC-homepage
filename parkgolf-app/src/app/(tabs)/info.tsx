import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CallButton, Card, InfoList, LinkButton, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { coursePar } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { useParkContent } from '@/store/park-content';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const mapQuery = (name: string) => encodeURIComponent(name.replace(/\s/g, ''));

export default function InfoScreen() {
  const theme = useTheme();
  const { facility, courses } = useParkContent();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const closedRows = [
    facility.closedWeekday !== null ? `매주 ${WEEKDAYS[facility.closedWeekday]}요일` : null,
    '법정공휴일 (일요일은 엽니다)',
    facility.seasonClosed
      ? `매년 ${facility.seasonClosed.from.replace('-', '월 ')}일~${facility.seasonClosed.to.replace('-', '월 ')}일 (${facility.seasonClosed.reason})`
      : null,
  ].filter(Boolean) as string[];

  return (
    <Screen title="ℹ️ 이용 안내" subtitle="시간 · 요금 · 오시는 길">
      <Card>
        <SectionTitle>🕘 언제 여나요</SectionTitle>
        {facility.seasons.map((s) => (
          <View key={s.id} style={{ paddingVertical: Spacing.one }}>
            <ThemedText style={{ fontWeight: 800, color: theme.primary }}>{s.label}</ThemedText>
            {s.sessions.map((x, i) => (
              <ThemedText key={i}>
                {i === 0 ? '오전' : '오후'} {x.start}~{x.end}
              </ThemedText>
            ))}
            {s.sessions.length > 1 ? (
              <ThemedText type="small" themeColor="textSecondary">
                코스 정비 {s.sessions[0].end}~{s.sessions[1].start} (들어갈 수 없음)
              </ThemedText>
            ) : null}
          </View>
        ))}
      </Card>

      <Card tone="danger">
        <SectionTitle>쉬는 날</SectionTitle>
        {closedRows.map((r) => (
          <ThemedText key={r}>· {r}</ThemedText>
        ))}
        {facility.closedDates.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            다가오는 휴장일: {facility.closedDates.map((c) => `${c.date.slice(5).replace('-', '/')} ${c.reason}`).join(', ')}
          </ThemedText>
        ) : null}
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ padding: Spacing.three, paddingBottom: Spacing.one }}>
          <SectionTitle>💳 이용 요금</SectionTitle>
          <ThemedText type="small" themeColor="textSecondary">한 번 들어가실 때 한 사람 기준입니다.</ThemedText>
        </View>
        <View style={[styles.tr, { backgroundColor: theme.backgroundSelected }]}>
          {['구분', '요금', '할인', '영암군민'].map((h) => (
            <ThemedText key={h} type="smallBold" style={styles.td}>
              {h}
            </ThemedText>
          ))}
        </View>
        {facility.fees.map((f) => (
          <View key={f.label} style={[styles.tr, { borderTopWidth: 1, borderTopColor: theme.border }]}>
            <ThemedText type="smallBold" style={styles.td}>{f.label}</ThemedText>
            <ThemedText type="small" style={styles.td}>{f.price}</ThemedText>
            <ThemedText type="small" style={styles.td}>{f.discount}</ThemedText>
            <ThemedText type="smallBold" style={[styles.td, { color: theme.primary }]}>{f.resident}</ThemedText>
          </View>
        ))}
        <View style={{ padding: Spacing.three }}>
          <ThemedText type="small">{facility.feeNote}</ThemedText>
        </View>
      </Card>

      <Card>
        <SectionTitle>📍 오시는 길</SectionTitle>
        <InfoList rows={[{ label: '주소', body: facility.address }, { label: '주차', body: facility.parking }]} />
        <LinkButton label="카카오맵 길찾기" url={`https://map.kakao.com/?q=${mapQuery(facility.name)}`} />
        <LinkButton label="네이버지도 길찾기" url={`https://map.naver.com/p/search/${mapQuery(facility.name)}`} />
      </Card>

      <Card>
        <SectionTitle>🏞 코스와 시설</SectionTitle>
        {courses.map((c) => (
          <View key={c.id} style={{ gap: Spacing.one, paddingBottom: Spacing.two }}>
            {c.photoUri ? <Image source={{ uri: c.photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} contentFit="cover" /> : null}
            <ThemedText style={{ fontWeight: 800 }}>
              {c.name} · {c.holes.length}홀 · 기준 {coursePar(c)}타
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {c.description} · 홀별 기준: {c.holes.map((h) => h.par).join(' ')}
            </ThemedText>
          </View>
        ))}
        <InfoList rows={[...facility.facilities, { label: '운영', body: facility.operator }]} />
      </Card>

      <Card>
        <SectionTitle>✅ 이렇게 이용해 주세요</SectionTitle>
        <InfoList rows={facility.rules} />
      </Card>

      <Card>
        <SectionTitle>❓ 자주 묻는 질문</SectionTitle>
        {facility.faq.map((f, i) => (
          <Pressable
            key={f.q}
            accessibilityRole="button"
            accessibilityState={{ expanded: openFaq === i }}
            onPress={() => setOpenFaq(openFaq === i ? null : i)}
            style={{ paddingVertical: Spacing.two, borderTopWidth: i ? 1 : 0, borderTopColor: theme.border, gap: Spacing.one }}>
            <ThemedText style={{ fontWeight: 800 }}>
              {openFaq === i ? '▾' : '▸'} {f.q}
            </ThemedText>
            {openFaq === i ? <ThemedText>{f.a}</ThemedText> : null}
          </Pressable>
        ))}
      </Card>

      <CallButton phone={facility.phone} label="문의 전화" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tr: { flexDirection: 'row', paddingVertical: Spacing.two, paddingHorizontal: Spacing.two, alignItems: 'center' },
  td: { flex: 1, textAlign: 'center' },
});
