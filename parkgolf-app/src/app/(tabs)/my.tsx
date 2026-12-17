import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, PrimaryButton, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useParkContent } from '@/store/park-content';
import { formatDateKo, isPast } from '@/lib/date';
import { useReservations } from '@/store/reservations';

export default function MyReservationsScreen() {
  const { courses } = useParkContent();
  const { reservations, cancel } = useReservations();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const sorted = [...reservations].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  return (
    <Screen title="내 예약" subtitle="출발 시간 전까지 취소할 수 있습니다 (예시 규칙)">
      {sorted.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: Spacing.five }}>
          <ThemedText themeColor="textSecondary">예약 내역이 없습니다.</ThemedText>
        </Card>
      ) : (
        sorted.map((r) => {
          const past = isPast(r.date, r.time);
          return (
            <Card key={r.id}>
              <ThemedText style={{ fontSize: 18, fontWeight: 700 }}>
                {formatDateKo(r.date)} {r.time}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {courses.find((c) => c.id === r.courseId)?.name} · {r.players}명 · 예약번호 {r.id}
              </ThemedText>
              {past ? (
                <ThemedText type="smallBold" themeColor="textSecondary">이용 완료</ThemedText>
              ) : confirmId === r.id ? (
                <View style={{ flexDirection: 'row', gap: Spacing.two }}>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton label="예약 취소 확정" tone="danger" onPress={() => { cancel(r.id); setConfirmId(null); }} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton label="돌아가기" onPress={() => setConfirmId(null)} />
                  </View>
                </View>
              ) : (
                <PrimaryButton label="예약 취소" tone="danger" onPress={() => setConfirmId(r.id)} />
              )}
            </Card>
          );
        })
      )}

      <PrimaryButton label="새 예약하기" onPress={() => router.navigate('/reserve')} />
    </Screen>
  );
}
