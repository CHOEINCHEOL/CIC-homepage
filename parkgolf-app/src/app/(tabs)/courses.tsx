import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Chip, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { coursePar } from '@/data/park';
import { useParkContent } from '@/store/park-content';
import { useTheme } from '@/hooks/use-theme';

export default function CoursesScreen() {
  const theme = useTheme();
  const { courses } = useParkContent();
  const [selected, setSelected] = useState(courses[0].id);
  const course = courses.find((c) => c.id === selected) ?? courses[0];
  const totalMeters = course.holes.reduce((s, h) => s + h.meters, 0);

  return (
    <Screen title="코스 안내" subtitle={`${courses.length}개 코스 · 코스당 9홀`}>
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        {courses.map((c) => (
          <Chip key={c.id} label={c.name} selected={c.id === selected} onPress={() => setSelected(c.id)} style={{ flex: 1 }} />
        ))}
      </View>

      <Card>
        {course.photoUri ? (
          <Image source={{ uri: course.photoUri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12 }} contentFit="cover" />
        ) : null}
        <ThemedText style={{ fontSize: 20, fontWeight: 700 }}>{course.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {course.description}
        </ThemedText>
        <ThemedText type="smallBold">
          기준타수 {coursePar(course)}타 · 총 {totalMeters}m
        </ThemedText>
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={[styles.tr, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" style={styles.td}>홀</ThemedText>
          <ThemedText type="smallBold" style={styles.td}>파(PAR)</ThemedText>
          <ThemedText type="smallBold" style={styles.td}>거리</ThemedText>
        </View>
        {course.holes.map((h) => (
          <View key={h.no} style={[styles.tr, { borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
            <ThemedText type="small" style={styles.td}>{h.no}번</ThemedText>
            <ThemedText type="small" style={styles.td}>{h.par}</ThemedText>
            <ThemedText type="small" style={styles.td}>{h.meters}m</ThemedText>
          </View>
        ))}
      </Card>

      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        홀 거리·파는 개발용 예시 값입니다.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tr: { flexDirection: 'row', paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  td: { flex: 1, textAlign: 'center' },
});
