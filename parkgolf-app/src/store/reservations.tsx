import { createContext, use, useState, type ReactNode } from 'react';

import { bookedByOthers } from '@/data/park';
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
  reservations: Reservation[];
  /** 해당 티타임에 남은 자리 수 */
  remaining: (date: string, courseId: string, time: string) => number;
  /** 성공하면 예약, 실패하면 사유 문자열 */
  reserve: (input: NewReservation) => Reservation | string;
  cancel: (id: string) => void;
};

const ReservationContext = createContext<Store | null>(null);

/**
 * 예약 상태 (앱 메모리에만 보관, 앱을 끄면 사라짐)
 * TODO: Supabase 연결 시 reserve/cancel을 DB 호출로 교체 (docs/schema.sql 참고)
 */
export function ReservationProvider({ children }: { children: ReactNode }) {
  const { facility } = useParkContent();
  const [reservations, setReservations] = useState<Reservation[]>([]);

  const mine = (date: string, courseId: string, time: string) =>
    reservations
      .filter((r) => r.date === date && r.courseId === courseId && r.time === time)
      .reduce((sum, r) => sum + r.players, 0);

  const remaining = (date: string, courseId: string, time: string) =>
    Math.max(0, facility.maxPerSlot - bookedByOthers(facility, date, courseId, time) - mine(date, courseId, time));

  const reserve = (input: NewReservation): Reservation | string => {
    if (input.players < 1 || input.players > facility.maxPerSlot) {
      return `인원은 1~${facility.maxPerSlot}명까지 선택할 수 있습니다.`;
    }
    if (reservations.some((r) => r.date === input.date)) {
      return '같은 날짜에는 1건만 예약할 수 있습니다. (예시 규칙)';
    }
    if (remaining(input.date, input.courseId, input.time) < input.players) {
      return '남은 자리가 부족합니다. 다른 시간을 선택해 주세요.';
    }
    const created: Reservation = {
      ...input,
      id: `R${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
    };
    setReservations((prev) => [...prev, created]);
    return created;
  };

  const cancel = (id: string) => setReservations((prev) => prev.filter((r) => r.id !== id));

  return (
    <ReservationContext value={{ reservations, remaining, reserve, cancel }}>{children}</ReservationContext>
  );
}

export function useReservations(): Store {
  const ctx = use(ReservationContext);
  if (!ctx) throw new Error('useReservations는 ReservationProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
