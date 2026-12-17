import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, PrimaryButton, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { coursePar } from '@/data/park';
import { useTheme } from '@/hooks/use-theme';
import { useParkContent } from '@/store/park-content';
import { PLAYER_COUNT, useScoreCard } from '@/store/score-card';

const diffText = (d: number) => (d === 0 ? '기준과 같음' : d > 0 ? `${d}타 많음` : `${-d}타 적음`);

export default function ScoreScreen() {
  const theme = useTheme();
  const { courses } = useParkContent();
  const { card, setName, setScore, clearAll } = useScoreCard();

  const [player, setPlayer] = useState(0);
  const [courseId, setCourseId] = useState(courses[0]?.id ?? 'A');
  const [hole, setHole] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);

  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  if (!course) return <Screen title="점수표">{null}</Screen>;
  const holeIdx = Math.min(hole, course.holes.length - 1);
  const par = course.holes[holeIdx].par;
  const cur = card.scores[player]?.[course.id]?.[holeIdx] ?? 0;

  const scoreOf = (p: number, cid: string) => (card.scores[p]?.[cid] ?? []).reduce((a, b) => a + (b || 0), 0);
  const total = courses.reduce((s, c) => s + scoreOf(player, c.id), 0);
  const totalPar = courses.reduce((s, c) => s + coursePar(c), 0);
  const playedDiff = courses.reduce(
    (s, c) => s + c.holes.reduce((d, h, i) => {
      const v = card.scores[player]?.[c.id]?.[i] ?? 0;
      return v > 0 ? d + v - h.par : d;
    }, 0),
    0,
  );
  const anyPlayed = total > 0;

  // 전체 홀 순서 (A1..A9, B1..B9)에서 이전/다음
  const flat = courses.flatMap((c) => c.holes.map((_, i) => ({ cid: c.id, i })));
  const pos = flat.findIndex((x) => x.cid === course.id && x.i === holeIdx);
  const go = (delta: number) => {
    const t = flat[pos + delta];
    if (!t) return;
    setCourseId(t.cid);
    setHole(t.i);
  };

  const playerLabel = (p: number) => card.names[p]?.trim() || `${p + 1}번 선수`;

  return (
    <Screen title="📝 점수표" subtitle="이 휴대폰에만 저장됩니다">
      <Card>
        <SectionTitle>👤 누구 점수를 적나요?</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {Array.from({ length: PLAYER_COUNT }, (_, p) => (
            <Chip key={p} label={playerLabel(p)} selected={p === player} onPress={() => setPlayer(p)} style={{ minWidth: 110 }} />
          ))}
        </View>
        <Field
          label={`이름 적기 (${player + 1}번 선수)`}
          value={card.names[player] ?? ''}
          onChangeText={(t) => setName(player, t)}
          placeholder="예: 김영암"
          maxLength={12}
        />
      </Card>

      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        {courses.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            sublabel={`1~${c.holes.length}홀`}
            selected={c.id === course.id}
            onPress={() => { setCourseId(c.id); setHole(0); }}
            style={{ flex: 1 }}
          />
        ))}
      </View>

      <Card style={{ alignItems: 'center', gap: Spacing.three }}>
        <ThemedText type="subtitle">
          {course.name} {holeIdx + 1}홀
        </ThemedText>
        <ThemedText themeColor="textSecondary">이 홀 기준 {par}타</ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.four }}>
          <BigButton label="−" a11y="한 타 빼기" onPress={() => setScore(player, course.id, holeIdx, cur <= 1 ? 0 : cur - 1)} disabled={cur === 0} />
          <ThemedText style={{ fontSize: 56, lineHeight: 64, fontWeight: 800, minWidth: 80, textAlign: 'center' }} accessibilityLiveRegion="polite">
            {cur === 0 ? '—' : cur}
          </ThemedText>
          <BigButton label="＋" a11y="한 타 더하기" onPress={() => setScore(player, course.id, holeIdx, cur === 0 ? par : cur + 1)} />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {cur === 0 ? `＋를 누르면 기준 ${par}타로 시작합니다` : cur === par ? '기준과 같아요' : cur > par ? `기준보다 ${cur - par}타 많아요` : `기준보다 ${par - cur}타 적어요`}
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.two, alignSelf: 'stretch' }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton tone="ghost" label="◀ 이전" onPress={() => go(-1)} disabled={pos <= 0} />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton label="다음 ▶" onPress={() => go(1)} disabled={pos >= flat.length - 1} />
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {flat.length}홀 중 {pos + 1}번째
        </ThemedText>
      </Card>

      <Card>
        <SectionTitle>📊 {playerLabel(player)} 점수 합계</SectionTitle>
        {courses.map((c) => (
          <View key={c.id} style={styles.sumRow}>
            <ThemedText>{c.name}</ThemedText>
            <ThemedText style={{ fontWeight: 800 }}>{scoreOf(player, c.id)}점</ThemedText>
          </View>
        ))}
        <View style={[styles.sumRow, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: Spacing.two }]}>
          <ThemedText style={{ fontWeight: 800 }}>{flat.length}홀 합계</ThemedText>
          <ThemedText type="subtitle">{total}점</ThemedText>
        </View>
        <View style={styles.sumRow}>
          <ThemedText themeColor="textSecondary">기준({totalPar}타)과 비교 · 적은 홀만</ThemedText>
          <ThemedText style={{ fontWeight: 800, color: playedDiff > 0 ? theme.danger : theme.primary }}>
            {anyPlayed ? diffText(playedDiff) : '아직 없음'}
          </ThemedText>
        </View>
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ padding: Spacing.three, paddingBottom: 0 }}>
          <SectionTitle>👥 {course.name} 함께 치는 분</SectionTitle>
        </View>
        <View style={[styles.tr, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" style={[styles.name]}>홀</ThemedText>
          {Array.from({ length: PLAYER_COUNT }, (_, p) => (
            <ThemedText key={p} type="smallBold" numberOfLines={1} style={styles.td}>
              {playerLabel(p)}
            </ThemedText>
          ))}
        </View>
        {course.holes.map((h, i) => (
          <Pressable
            key={h.no}
            onPress={() => setHole(i)}
            accessibilityRole="button"
            accessibilityLabel={`${h.no}홀로 이동`}
            style={[styles.tr, { borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: i === holeIdx ? theme.primarySoft : undefined }]}>
            <ThemedText type="small" style={styles.name}>
              {h.no}홀 (P{h.par})
            </ThemedText>
            {Array.from({ length: PLAYER_COUNT }, (_, p) => {
              const v = card.scores[p]?.[course.id]?.[i] ?? 0;
              return (
                <ThemedText key={p} type="smallBold" style={styles.td}>
                  {v || '·'}
                </ThemedText>
              );
            })}
          </Pressable>
        ))}
      </Card>

      {confirmClear ? (
        <Card tone="danger">
          <ThemedText style={{ fontWeight: 800 }}>모든 분의 점수를 지울까요?</ThemedText>
          <PrimaryButton tone="danger" label="네, 지울게요" onPress={() => { clearAll(); setConfirmClear(false); }} />
          <PrimaryButton tone="ghost" label="아니오" onPress={() => setConfirmClear(false)} />
        </Card>
      ) : (
        <PrimaryButton tone="ghost" label="점수 모두 지우기" onPress={() => setConfirmClear(true)} />
      )}
    </Screen>
  );
}

function BigButton({ label, onPress, disabled, a11y }: { label: string; onPress: () => void; disabled?: boolean; a11y: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 84,
        height: 84,
        borderRadius: 42,
        backgroundColor: theme.primary,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.75 : 1,
      })}>
      <ThemedText style={{ color: theme.onPrimary, fontSize: 44, lineHeight: 50, fontWeight: 800 }}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.two, paddingHorizontal: Spacing.two },
  name: { width: 96 },
  td: { flex: 1, textAlign: 'center' },
});
