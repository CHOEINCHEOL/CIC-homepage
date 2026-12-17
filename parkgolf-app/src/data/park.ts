/**
 * 예시 데이터 (Supabase 연결 전 임시 사용)
 * - 시설명, 운영시간, 요금, 코스 구성은 모두 가상의 값임.
 * - 실제 운영 조례·규칙이 확정되면 서버(DB)에서 불러오도록 교체할 것.
 */

export type Hole = { no: number; par: 3 | 4 | 5; meters: number };

export type Course = {
  id: string;
  name: string;
  description: string;
  holes: Hole[];
  /** 관리자가 올린 코스 사진 (기기 내 파일 주소) */
  photoUri?: string;
};

export type Notice = { id: string; date: string; title: string; body: string; photoUri?: string };

export type Fee = { label: string; price: string };

export type Facility = {
  name: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  /** 0=일 ... 6=토, null이면 정기휴장 없음 */
  closedWeekday: number | null;
  closedNote: string;
  maxPerSlot: number;
  slotMinutes: number;
  fees: Fee[];
};

export type ParkContent = { facility: Facility; courses: Course[]; notices: Notice[] };

const facility: Facility = {
  name: '○○ 파크골프장',
  address: '○○시 ○○구 ○○로 (예시 주소)',
  phone: '000-000-0000',
  openTime: '07:00',
  closeTime: '17:00',
  /** 0=일 ... 6=토 */
  closedWeekday: 1,
  closedNote: '매주 월요일 정기 휴장 (공휴일이면 다음 날)',
  /** 한 조(티타임)당 최대 인원 */
  maxPerSlot: 4,
  /** 티타임 간격(분) */
  slotMinutes: 10,
  fees: [
    { label: '관내 주민', price: '예시 2,000원' },
    { label: '관외 이용자', price: '예시 4,000원' },
    { label: '65세 이상·장애인', price: '예시 감면' },
  ],
};

function makeHoles(pars: Hole['par'][]): Hole[] {
  const metersByPar = { 3: 50, 4: 80, 5: 110 } as const;
  return pars.map((par, i) => ({ no: i + 1, par, meters: metersByPar[par] + (i % 3) * 5 }));
}

const courses: Course[] = [
  {
    id: 'A',
    name: 'A코스',
    description: '평지 위주, 초보자에게 추천',
    holes: makeHoles([3, 4, 3, 4, 5, 3, 4, 3, 4]),
  },
  {
    id: 'B',
    name: 'B코스',
    description: '완만한 경사, 벙커 2곳',
    holes: makeHoles([4, 3, 4, 3, 4, 5, 3, 4, 3]),
  },
  {
    id: 'C',
    name: 'C코스',
    description: '강변 구간, 바람 영향 있음',
    holes: makeHoles([3, 3, 4, 5, 4, 3, 4, 4, 3]),
  },
  {
    id: 'D',
    name: 'D코스',
    description: '경사·장애물이 많은 상급 코스',
    holes: makeHoles([4, 5, 3, 4, 3, 4, 5, 3, 3]),
  },
];

const notices: Notice[] = [
  {
    id: 'n1',
    date: '2026-12-15',
    title: '동절기 운영시간 안내',
    body: '12월~2월은 07:00~17:00로 운영합니다. (예시 공지)',
  },
  {
    id: 'n2',
    date: '2026-12-10',
    title: '결빙 시 일부 코스 임시 휴장',
    body: '아침 결빙이 있으면 D코스는 10시 이후 개장합니다. (예시 공지)',
  },
];

/** 앱 첫 실행 시 기본값 (관리자 메뉴에서 수정) */
export const defaultContent: ParkContent = { facility, courses, notices };

export function coursePar(course: Course) {
  return course.holes.reduce((sum, h) => sum + h.par, 0);
}

/** 운영시간 안의 티타임 목록 (예: 07:00, 07:10 ...) */
export function teeTimes(facility: Facility): string[] {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const out: string[] = [];
  // 마감 2시간 전까지만 출발 가능 (9홀 기준 소요시간 가정)
  for (let m = toMin(facility.openTime); m <= toMin(facility.closeTime) - 120; m += facility.slotMinutes) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return out;
}

/** 다른 이용자의 예약 인원 (예시: 날짜·코스·시간으로 정해지는 가짜 값) */
export function bookedByOthers(facility: Facility, date: string, courseId: string, time: string): number {
  let h = 0;
  for (const ch of `${date}|${courseId}|${time}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % (facility.maxPerSlot + 1);
}
