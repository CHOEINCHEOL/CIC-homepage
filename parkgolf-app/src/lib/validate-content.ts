import type { ParkContent } from '@/data/park';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 관리자 입력값 점검. 문제가 있으면 사유 목록, 없으면 빈 배열 */
export function validateContent(c: ParkContent): string[] {
  const errors: string[] = [];
  const f = c.facility;

  if (!f.name.trim()) errors.push('시설명을 입력해 주세요.');
  if (!TIME.test(f.openTime) || !TIME.test(f.closeTime)) {
    errors.push('운영시간은 07:00 형식(24시간)으로 입력해 주세요.');
  } else if (f.openTime >= f.closeTime) {
    errors.push('마감 시간은 개장 시간보다 늦어야 합니다.');
  }
  if (!Number.isInteger(f.maxPerSlot) || f.maxPerSlot < 1 || f.maxPerSlot > 8) {
    errors.push('1조 최대 인원은 1~8명으로 입력해 주세요.');
  }
  if (!Number.isInteger(f.slotMinutes) || f.slotMinutes < 5 || f.slotMinutes > 60) {
    errors.push('티타임 간격은 5~60분으로 입력해 주세요.');
  }
  if (f.fees.some((fee) => !fee.label.trim())) errors.push('요금 구분명이 비어 있는 줄이 있습니다.');

  if (c.courses.length === 0) errors.push('코스는 1개 이상 있어야 합니다.');
  c.courses.forEach((course) => {
    if (!course.name.trim()) errors.push(`코스 이름이 비어 있습니다. (${course.id})`);
    if (course.holes.some((h) => !Number.isFinite(h.meters) || h.meters <= 0)) {
      errors.push(`${course.name || course.id}: 홀 거리는 0보다 커야 합니다.`);
    }
  });

  if (c.notices.some((n) => !n.title.trim())) errors.push('제목이 비어 있는 공지가 있습니다.');
  return errors;
}
