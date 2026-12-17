const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 로컬 시간 기준 YYYY-MM-DD */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 오늘부터 n일 */
export function nextDays(n: number, from = new Date()): Date[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    return d;
  });
}

export function weekdayLabel(d: Date): string {
  return WEEKDAYS[d.getDay()];
}

/** 12월 17일 (목) */
export function formatDateKo(key: string): string {
  const d = fromDateKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${weekdayLabel(d)})`;
}

/** 해당 날짜·시각이 이미 지났는지 */
export function isPast(dateKey: string, time: string, now = new Date()): boolean {
  const [h, m] = time.split(':').map(Number);
  const d = fromDateKey(dateKey);
  d.setHours(h, m, 0, 0);
  return d.getTime() <= now.getTime();
}
