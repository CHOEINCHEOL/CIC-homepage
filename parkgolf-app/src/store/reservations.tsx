import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { blockedReason, bookedByOthers, closedReason, teeTimes } from '@/data/park';
import { friendlyError, supabase } from '@/lib/supabase';
import { useParkContent } from '@/store/park-content';

export type Reservation = {
  id: string;
  date: string; // YYYY-MM-DD
  courseId: string;
  time: string; // HH:mm
  players: number;
  createdAt: string;
};

type NewReservation = Omit<Reservation, 'id' | 'createdAt'>;

type Store = {
  /** 이 기기(이용자)의 예약 */
  reservations: Reservation[];
  /** 해당 티타임에 남은 자리 수 */
  remaining: (date: string, courseId: string, time: string) => number;
  /** 날짜를 고를 때 서버에서 시간대별 인원을 다시 불러옴 */
  loadDate: (date: string) => Promise<void>;
  /** 성공하면 예약, 실패하면 사유 문자열 */
  reserve: (input: NewReservation) => Promise<Reservation | string>;
  cancel: (id: string) => Promise<string | null>;
  /** 관리자: 오늘 이후 전체 예약 */
  loadAll: () => Promise<Reservation[] | string>;
};

const ReservationContext = createContext<Store | null>(null);

type Row = { id: string; play_date: string; course_id: string; tee_time: string; players: number; created_at: string };
const fromRow = (r: Row): Reservation => ({
  id: r.id,
  date: r.play_date,
  courseId: r.course_id,
  time: r.tee_time.slice(0, 5),
  players: r.players,
  createdAt: r.created_at,
});
const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/**
 * 예약
 * - 서버 모드: 이용자는 익명 로그인 후 예약. 정원·휴장·마감 검사는 서버(DB)가 최종 판단
 * - 기기 안 모드: 앱 메모리에만 보관 (다른 이용자 인원은 가짜 값)
 */
export function ReservationProvider({ children }: { children: ReactNode }) {
  const { facility, adminUnlocked } = useParkContent();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  /** 서버 모드: `${date}|${course}|${time}` → 예약 인원 합계 */
  const [counts, setCounts] = useState<Record<string, number>>({});

  const fetchMine = async (): Promise<Reservation[]> => {
    if (!supabase) return [];
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return [];
    const { data } = await supabase
      .from('reservations')
      .select('id, play_date, course_id, tee_time, players, created_at')
      .eq('user_id', auth.user.id)
      .gte('play_date', todayKst())
      .order('play_date')
      .order('tee_time');
    return (data as Row[] | null)?.map(fromRow) ?? [];
  };

  useEffect(() => {
    if (supabase) fetchMine().then(setReservations);
    // 관리자 로그인/로그아웃으로 계정이 바뀌면 다시 불러옴
     
  }, [adminUnlocked]);

  const loadDate = async (date: string) => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('slot_counts', { p_date: date });
    if (error) return;
    setCounts((prev) => {
      const next = Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(`${date}|`)));
      for (const r of (data ?? []) as { course_id: string; tee_time: string; booked: number }[]) {
        next[`${date}|${r.course_id}|${r.tee_time}`] = r.booked;
      }
      return next;
    });
  };

  const localMine = (date: string, courseId: string, time: string) =>
    reservations.filter((r) => r.date === date && r.courseId === courseId && r.time === time).reduce((s, r) => s + r.players, 0);

  const remaining = (date: string, courseId: string, time: string) =>
    supabase
      ? Math.max(0, facility.maxPerSlot - (counts[`${date}|${courseId}|${time}`] ?? 0))
      : Math.max(0, facility.maxPerSlot - bookedByOthers(facility, date, courseId, time) - localMine(date, courseId, time));

  const reserve = async (input: NewReservation): Promise<Reservation | string> => {
    // 앱에서 먼저 걸러 내고(빠른 안내), 서버가 다시 한 번 확인함
    if (input.players < 1 || input.players > facility.maxPerSlot) return `인원은 1~${facility.maxPerSlot}명까지 선택할 수 있습니다.`;
    const closed = closedReason(facility, input.date);
    if (closed) return `휴장일입니다. (${closed})`;
    if (!teeTimes(facility, input.date).includes(input.time)) return '운영시간이 아닙니다.';
    const blocked = blockedReason(facility, input.date, input.time);
    if (blocked) return `이 시간은 일반 예약이 마감되었습니다. (${blocked})`;
    if (reservations.some((r) => r.date === input.date)) return '같은 날짜에는 1건만 예약할 수 있습니다.';
    if (remaining(input.date, input.courseId, input.time) < input.players) return '남은 자리가 부족합니다. 다른 시간을 선택해 주세요.';

    if (!supabase) {
      const created: Reservation = { ...input, id: `R${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString() };
      setReservations((prev) => [...prev, created]);
      return created;
    }

    const { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) return friendlyError(error);
    }
    const { data, error } = await supabase
      .from('reservations')
      .insert({ play_date: input.date, course_id: input.courseId, tee_time: input.time, players: input.players })
      .select('id, play_date, course_id, tee_time, players, created_at')
      .single();
    await loadDate(input.date);
    if (error) return friendlyError(error);
    const created = fromRow(data as Row);
    setReservations((prev) => [...prev, created]);
    return created;
  };

  const cancel = async (id: string): Promise<string | null> => {
    if (!supabase) {
      setReservations((prev) => prev.filter((r) => r.id !== id));
      return null;
    }
    const target = reservations.find((r) => r.id === id);
    const { error } = await supabase.from('reservations').delete().eq('id', id);
    if (error) return friendlyError(error);
    setReservations((prev) => prev.filter((r) => r.id !== id));
    if (target) await loadDate(target.date);
    return null;
  };

  const loadAll = async (): Promise<Reservation[] | string> => {
    if (!supabase) return reservations;
    const { data, error } = await supabase
      .from('reservations')
      .select('id, play_date, course_id, tee_time, players, created_at')
      .gte('play_date', todayKst())
      .order('play_date')
      .order('tee_time');
    if (error) return friendlyError(error);
    return (data as Row[]).map(fromRow);
  };

  return (
    <ReservationContext value={{ reservations, remaining, loadDate, reserve, cancel, loadAll }}>{children}</ReservationContext>
  );
}

export function useReservations(): Store {
  const ctx = use(ReservationContext);
  if (!ctx) throw new Error('useReservations는 ReservationProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
