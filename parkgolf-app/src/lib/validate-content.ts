import type { ParkContent } from '@/data/park';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** 관리자 입력값 점검. 문제가 있으면 사유 목록, 없으면 빈 배열 */
export function validateContent(c: ParkContent): string[] {
  const errors: string[] = [];
  const f = c.facility;

  if (!f.name.trim()) errors.push('시설명을 입력해 주세요.');
  if (!/\d{2,4}-?\d{3,4}-?\d{4}/.test(f.phone)) errors.push('전화번호를 확인해 주세요. (예: 061-470-2795)');
  if (!Number.isInteger(f.maxPerSlot) || f.maxPerSlot < 1 || f.maxPerSlot > 8) errors.push('1조 최대 인원은 1~8명으로 입력해 주세요.');
  if (!Number.isInteger(f.slotMinutes) || f.slotMinutes < 5 || f.slotMinutes > 60) errors.push('티타임 간격은 5~60분으로 입력해 주세요.');

  f.seasons.forEach((s) => {
    let prevEnd = '';
    s.sessions.forEach((x, i) => {
      const name = `${s.label} ${i === 0 ? '오전' : '오후'}`;
      if (!TIME.test(x.start) || !TIME.test(x.end)) errors.push(`${name}: 시간은 09:00 형식으로 적어 주세요.`);
      else if (x.start >= x.end) errors.push(`${name}: 끝 시각이 시작보다 늦어야 합니다.`);
      else if (prevEnd && x.start < prevEnd) errors.push(`${name}: 오전 운영과 시간이 겹칩니다.`);
      prevEnd = x.end;
    });
  });

  if (f.seasonClosed && (!MD.test(f.seasonClosed.from) || !MD.test(f.seasonClosed.to) || f.seasonClosed.from > f.seasonClosed.to)) {
    errors.push('매년 휴장 기간은 03-01 형식이며, 끝이 시작보다 늦어야 합니다.');
  }
  if (f.closedDates.some((d) => !DATE.test(d.date))) errors.push('휴장일 날짜는 2026-12-25 형식으로 적어 주세요.');

  f.blocks.forEach((b) => {
    if (!DATE.test(b.from) || !DATE.test(b.to) || b.from > b.to) errors.push(`예약 마감(${b.reason}): 기간을 확인해 주세요.`);
    if (!TIME.test(b.start) || !TIME.test(b.end) || b.start >= b.end) errors.push(`예약 마감(${b.reason}): 시각을 확인해 주세요.`);
    if (b.weekdays.length === 0) errors.push(`예약 마감(${b.reason}): 요일을 하나 이상 골라 주세요.`);
  });

  if (f.fees.some((fee) => !fee.label.trim())) errors.push('요금 구분명이 비어 있는 줄이 있습니다.');

  if (c.courses.length === 0) errors.push('코스는 1개 이상 있어야 합니다.');
  c.courses.forEach((course) => {
    if (!course.name.trim()) errors.push(`코스 이름이 비어 있습니다. (${course.id})`);
  });

  if (c.notices.some((n) => !n.title.trim())) errors.push('제목이 비어 있는 공지가 있습니다.');
  return errors;
}
