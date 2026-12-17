/**
 * 영암 파크골프장 기본 데이터
 * 출처: 저장소의 index.html (영암 파크골프장 모바일 이용법, 2026-12 기준)
 * - 관리자 메뉴에서 수정하며, 서버 연결 전에는 앱을 끄면 이 값으로 돌아감.
 */
import { fromDateKey } from '@/lib/date';

export type Hole = { no: number; par: 3 | 4 | 5 };

export type Course = {
  id: string;
  name: string;
  description: string;
  holes: Hole[];
  photoUri?: string;
};

export type Notice = {
  id: string;
  date: string;
  tag: string;
  /** 주의 공지(노란 표시) */
  warn: boolean;
  title: string;
  body: string;
  photoUri?: string;
};

export type Fee = { label: string; price: string; discount: string; resident: string };

export type Session = { start: string; end: string };

export type Season = {
  id: string;
  label: string;
  months: number[];
  sessions: Session[];
};

/** 일반 예약을 받지 않는 시간 (예: 강습) */
export type BlockRule = {
  id: string;
  from: string; // YYYY-MM-DD
  to: string;
  weekdays: number[]; // 0=일 ... 6=토
  start: string;
  end: string;
  reason: string;
};

export type InfoRow = { label: string; body: string };

export type Facility = {
  name: string;
  operator: string;
  address: string;
  phone: string;
  parking: string;
  officialUrl: string;
  /** 0=일 ... 6=토, null이면 정기휴장 요일 없음 */
  closedWeekday: number | null;
  /** 매년 쉬는 기간 MM-DD */
  seasonClosed: { from: string; to: string; reason: string } | null;
  /** 법정공휴일·임시 휴장일 (YYYY-MM-DD) */
  closedDates: { date: string; reason: string }[];
  seasons: Season[];
  maxPerSlot: number;
  slotMinutes: number;
  fees: Fee[];
  feeNote: string;
  bookingRules: InfoRow[];
  blocks: BlockRule[];
  /** 앱 안 온라인 예약 사용 여부 (꺼져 있으면 전화 예약 안내만 보임) */
  onlineBooking: boolean;
  facilities: InfoRow[];
  rules: InfoRow[];
  faq: { q: string; a: string }[];
};

export type ParkContent = { facility: Facility; courses: Course[]; notices: Notice[] };

const facility: Facility = {
  name: '영암 파크골프장',
  operator: '영암군 (인재육성체육과)',
  address: '전남광주통합특별시 영암군 영암읍 여운재로 272 (옛 장암초 터)',
  phone: '061-470-2795',
  parking: '무료 주차 43대',
  officialUrl: 'https://www.eshare.go.kr/UserPortal/Upv/UprResrcGym/index.do?rsrc_no=GE26M4939553',
  closedWeekday: 1,
  seasonClosed: { from: '03-01', to: '04-30', reason: '잔디 보호 정기 휴장' },
  closedDates: [
    { date: '2026-12-25', reason: '법정공휴일 (성탄절)' },
    { date: '2027-01-01', reason: '법정공휴일 (신정)' },
  ],
  seasons: [
    { id: 'winter', label: '겨울 (12월~2월)', months: [12, 1, 2], sessions: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }] },
    { id: 'spring-fall', label: '봄·가을 (5~6월, 9~11월)', months: [5, 6, 9, 10, 11], sessions: [{ start: '06:00', end: '12:00' }, { start: '14:00', end: '20:00' }] },
    { id: 'summer', label: '여름 (7~8월)', months: [7, 8], sessions: [{ start: '06:00', end: '12:00' }, { start: '15:00', end: '21:00' }] },
  ],
  maxPerSlot: 4,
  slotMinutes: 10,
  fees: [
    { label: '어른', price: '7,000원', discount: '3,500원', resident: '무료' },
    { label: '군인·학생', price: '5,000원', discount: '2,500원', resident: '무료' },
    { label: '어린이', price: '3,000원', discount: '1,500원', resident: '무료' },
  ],
  feeNote:
    '할인 대상: 65세 이상, 국가유공자, 장애인, 기초생활수급자, 다자녀가정. 할인과 군민 무료는 신분증 같은 증빙 서류 원본을 안내소에 보여 주셔야 됩니다. 사본은 안 됩니다.',
  bookingRules: [
    { label: '누가 예약하나요', body: '영암군 밖에서 오시는 분과 21명 이상인 영암군민 단체는 전화로 미리 예약해 주세요.' },
    { label: '영암군민', body: '영암군민은 20명까지 예약 없이 이용할 수 있습니다.' },
    { label: '전화 받는 시간', body: '낮 12시부터 오후 2시까지는 받지 않습니다. 월요일에는 전화도 받지 않습니다.' },
    { label: '요금 내는 곳', body: '안내소에서 실물 카드나 모바일 결제로 냅니다. 현금은 받지 않습니다.' },
    { label: '취소', body: '취소 수수료는 없습니다. 다만 군 공공 행사가 잡히면 예약이 취소될 수 있습니다.' },
  ],
  blocks: [
    { id: 'lesson-2026', from: '2026-11-01', to: '2026-12-31', weekdays: [4, 5], start: '14:00', end: '16:00', reason: '스포츠클럽 파크골프 강습' },
  ],
  onlineBooking: false,
  facilities: [
    { label: '코스', body: '18홀 (A코스 9홀 · B코스 9홀)' },
    { label: '한 조 인원', body: '4명이 한 조입니다.' },
    { label: '장애인 코스', body: 'A코스 9홀은 장애인도 이용할 수 있는 코스입니다.' },
    { label: '편의 시설', body: '무료 주차장, 장애인 화장실, 공공 와이파이' },
  ],
  rules: [
    { label: '요금', body: '카드(실물)나 모바일 간편결제만 됩니다. 현금은 받지 않습니다.' },
    { label: '할인', body: '신분증 같은 증빙 서류 원본을 안내소에 보여 주세요.' },
    { label: '정비 시간', body: '낮 정비 시간에는 코스에 들어갈 수 없습니다.' },
    { label: '비 오는 날', body: '비가 많이 오면 임시로 쉽니다. 출발 전에 전화로 확인해 주세요.' },
    { label: '안전', body: '앞 팀과 거리를 두고, 다른 분이 공을 칠 때는 가까이 가지 마세요.' },
    { label: '응급', body: '다치셨으면 119에 먼저 전화하세요.' },
  ],
  faq: [
    { q: '처음 가도 되나요?', a: '네. 영암군민은 예약 없이 오셔도 됩니다. 영암군 밖에서 오시면 061-470-2795로 먼저 전화해 주세요.' },
    { q: '몇 명이 한 조인가요?', a: '4명이 한 조입니다.' },
    { q: '주차할 곳이 있나요?', a: '네. 무료 주차장이 43대 있습니다.' },
    { q: '화장실이 있나요?', a: '네. 장애인 화장실도 있습니다.' },
    { q: '비가 오면 쉬나요?', a: '비가 많이 오면 임시로 쉽니다. 나오시기 전에 전화로 확인해 주세요.' },
    { q: '휠체어로도 칠 수 있나요?', a: '네. A코스 9홀이 장애인도 이용할 수 있는 코스입니다.' },
    { q: '돈은 어떻게 내나요?', a: '안내소에서 실물 카드나 모바일 간편결제로 냅니다. 현금은 받지 않습니다. 영암군민은 신분증 원본을 보여 주시면 무료입니다.' },
    { q: '언제 쉬나요?', a: '매주 월요일, 법정공휴일(일요일은 엽니다), 매년 3월 1일부터 4월 30일까지 쉽니다.' },
  ],
};

const PARS: Hole['par'][] = [3, 4, 3, 4, 3, 4, 3, 4, 5];
const holes = (): Hole[] => PARS.map((par, i) => ({ no: i + 1, par }));

const courses: Course[] = [
  { id: 'A', name: 'A코스', description: '9홀 · 장애인도 이용할 수 있는 코스', holes: holes() },
  { id: 'B', name: 'B코스', description: '9홀', holes: holes() },
];

const notices: Notice[] = [
  {
    id: 'n1',
    date: '2026-11-01',
    tag: '예약',
    warn: true,
    title: '12월 31일까지 목·금 오후 2~4시 일반 예약 마감',
    body: '2026년 11월 1일부터 12월 31일까지 매주 목·금요일 오후 2시부터 4시까지는 스포츠클럽 파크골프 강습으로 일반 예약이 마감되었습니다.',
  },
  {
    id: 'n2',
    date: '2026-12-01',
    tag: '운영 시간',
    warn: false,
    title: '12월부터 2월까지는 오전 9시에 엽니다',
    body: '오전은 9시부터 12시까지, 오후는 1시부터 5시까지입니다. 낮 12시부터 1시까지는 코스 정비로 들어가실 수 없습니다.',
  },
  {
    id: 'n3',
    date: '2026-12-01',
    tag: '휴장',
    warn: true,
    title: '내년 3월 1일부터 4월 30일까지 쉽니다',
    body: '잔디를 보호하는 기간입니다. 봄에 오시려면 5월부터 이용하실 수 있습니다.',
  },
  {
    id: 'n4',
    date: '2026-12-01',
    tag: '이용 안내',
    warn: false,
    title: '영암군민은 무료입니다 (신분증 원본 지참)',
    body: '65세 이상 어르신, 국가유공자, 장애인, 기초생활수급자, 다자녀가정은 50% 할인입니다. 할인은 신분증 같은 증빙 서류 원본을 안내소에 보여 주셔야 됩니다.',
  },
];

export const defaultContent: ParkContent = { facility, courses, notices };

/* ───────────── 계산 ───────────── */

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function coursePar(course: Course) {
  return course.holes.reduce((sum, h) => sum + h.par, 0);
}

export function seasonFor(f: Facility, month: number): Season | undefined {
  return f.seasons.find((s) => s.months.includes(month));
}

/** 그 날 쉬면 사유, 열면 null */
export function closedReason(f: Facility, dateKey: string): string | null {
  const d = fromDateKey(dateKey);
  const md = dateKey.slice(5);
  const special = f.closedDates.find((c) => c.date === dateKey);
  if (special) return special.reason;
  if (f.seasonClosed && md >= f.seasonClosed.from && md <= f.seasonClosed.to) return f.seasonClosed.reason;
  if (f.closedWeekday !== null && d.getDay() === f.closedWeekday) return '정기 휴장일';
  if (!seasonFor(f, d.getMonth() + 1)) return '운영시간 미설정';
  return null;
}

/** 그 시각이 일반 예약 마감 시간이면 사유 */
export function blockedReason(f: Facility, dateKey: string, time: string): string | null {
  const dow = fromDateKey(dateKey).getDay();
  const m = toMin(time);
  const hit = f.blocks.find(
    (b) => dateKey >= b.from && dateKey <= b.to && b.weekdays.includes(dow) && m >= toMin(b.start) && m < toMin(b.end),
  );
  return hit ? hit.reason : null;
}

/**
 * 출발 가능한 티타임
 * 전제: 각 운영 구간이 끝나기 1시간 전까지 출발 (9홀 소요시간 가정 [확인 필요])
 */
export function teeTimes(f: Facility, dateKey: string): string[] {
  if (closedReason(f, dateKey)) return [];
  const season = seasonFor(f, fromDateKey(dateKey).getMonth() + 1);
  if (!season || f.slotMinutes < 5) return [];
  const out: string[] = [];
  for (const s of season.sessions) {
    for (let m = toMin(s.start); m <= toMin(s.end) - 60; m += f.slotMinutes) out.push(fmtMin(m));
  }
  return out;
}

export type TodayStatus = { tone: 'open' | 'break' | 'closed'; main: string; desc: string };

/** 지금 운영 상태 (참고자료 statusAt 규칙을 따름) */
export function statusAt(f: Facility, now: Date, todayKey: string): TodayStatus {
  const reason = closedReason(f, todayKey);
  if (reason) return { tone: 'closed', main: `오늘은 쉽니다 (${reason})`, desc: '방문 전에 전화로 확인해 주세요.' };
  const season = seasonFor(f, now.getMonth() + 1)!;
  const mins = now.getHours() * 60 + now.getMinutes();
  const ss = [...season.sessions].sort((a, b) => toMin(a.start) - toMin(b.start));
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i];
    if (mins < toMin(s.start)) {
      return i === 0
        ? { tone: 'closed', main: '아직 문을 열기 전입니다', desc: `오늘 ${s.start}부터 들어가실 수 있습니다.` }
        : { tone: 'break', main: '지금은 코스 정비 시간입니다', desc: `${s.start}부터 다시 들어가실 수 있습니다.` };
    }
    if (mins < toMin(s.end)) {
      const next = ss[i + 1];
      return {
        tone: 'open',
        main: `지금 문을 열었습니다 (${i === 0 ? '오전' : '오후'})`,
        desc: `${s.start}~${s.end} 이용${next ? ` · ${s.end}부터 코스 정비` : ''}`,
      };
    }
  }
  return { tone: 'closed', main: '오늘은 문을 닫았습니다', desc: '다음 운영일에 이용해 주세요.' };
}

/** 다른 이용자의 예약 인원 (서버 연결 전 가짜 값) */
export function bookedByOthers(f: Facility, date: string, courseId: string, time: string): number {
  let h = 0;
  for (const ch of `${date}|${courseId}|${time}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % (f.maxPerSlot + 1);
}
