import { createContext, use, useState, type ReactNode } from 'react';

import { defaultContent, type ParkContent } from '@/data/park';

type Store = ParkContent & {
  /** 관리자 화면에서 고친 내용을 이용자 화면에 반영 */
  publish: (next: ParkContent) => void;
  /** 관리자 잠금 해제 여부 */
  adminUnlocked: boolean;
  unlockAdmin: (pin: string) => boolean;
  lockAdmin: () => void;
  changePin: (current: string, next: string) => string | null;
};

const ParkContentContext = createContext<Store | null>(null);

/**
 * 시설 정보·요금·공지·코스 (앱 메모리에만 보관, 앱을 끄면 기본값으로 돌아감)
 * TODO: Supabase 연결 시
 *   - publish → DB 저장(관리자 계정만 쓰기 허용, RLS)
 *   - 사진 → Supabase Storage 업로드 후 공개 URL 저장
 *   - PIN 잠금 → Supabase Auth 로그인 + 관리자 역할 확인으로 교체
 */
export function ParkContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ParkContent>(defaultContent);
  // 개발용 초기 PIN. 실제 운영에서는 반드시 서버 로그인으로 바꿀 것.
  const [pin, setPin] = useState('0000');
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const store: Store = {
    ...content,
    publish: (next) => setContent(next),
    adminUnlocked,
    unlockAdmin: (input) => {
      const ok = input === pin;
      setAdminUnlocked(ok);
      return ok;
    },
    lockAdmin: () => setAdminUnlocked(false),
    changePin: (current, next) => {
      if (current !== pin) return '현재 PIN이 맞지 않습니다.';
      if (!/^\d{4,8}$/.test(next)) return '새 PIN은 숫자 4~8자리로 입력해 주세요.';
      setPin(next);
      return null;
    },
  };

  return <ParkContentContext value={store}>{children}</ParkContentContext>;
}

export function useParkContent(): Store {
  const ctx = use(ParkContentContext);
  if (!ctx) throw new Error('useParkContent는 ParkContentProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
