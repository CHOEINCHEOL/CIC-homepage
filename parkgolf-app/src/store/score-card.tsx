import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

const KEY = 'pg.scoreCard.v1';
export const MAX_SCORE = 15;
export const PLAYER_COUNT = 4;

/** scores[선수][코스ID][홀 번호-1] = 타수 (0은 아직 안 적음) */
export type ScoreCard = {
  names: string[];
  scores: Record<string, number[]>[];
};

const empty = (): ScoreCard => ({
  names: Array.from({ length: PLAYER_COUNT }, () => ''),
  scores: Array.from({ length: PLAYER_COUNT }, () => ({})),
});

type Store = {
  card: ScoreCard;
  setName: (player: number, name: string) => void;
  setScore: (player: number, courseId: string, holeIndex: number, value: number) => void;
  clearAll: () => void;
};

const ScoreContext = createContext<Store | null>(null);

/** 점수표 (이 기기에만 저장. 서버로 보내지 않음) */
export function ScoreCardProvider({ children }: { children: ReactNode }) {
  const [card, setCard] = useState<ScoreCard>(empty);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as ScoreCard;
        if (Array.isArray(parsed?.names) && Array.isArray(parsed?.scores)) setCard(parsed);
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(card)).catch(() => {});
  }, [card]);

  const setName = (player: number, name: string) =>
    setCard((c) => ({ ...c, names: c.names.map((n, i) => (i === player ? name.slice(0, 12) : n)) }));

  const setScore = (player: number, courseId: string, holeIndex: number, value: number) =>
    setCard((c) => ({
      ...c,
      scores: c.scores.map((s, i) => {
        if (i !== player) return s;
        const row = [...(s[courseId] ?? [])];
        row[holeIndex] = Math.max(0, Math.min(MAX_SCORE, value));
        return { ...s, [courseId]: row };
      }),
    }));

  const clearAll = () => setCard((c) => ({ ...c, scores: c.scores.map(() => ({})) }));

  return <ScoreContext value={{ card, setName, setScore, clearAll }}>{children}</ScoreContext>;
}

export function useScoreCard(): Store {
  const ctx = use(ScoreContext);
  if (!ctx) throw new Error('useScoreCard는 ScoreCardProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
