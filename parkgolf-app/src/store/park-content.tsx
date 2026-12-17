import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { defaultContent, type ParkContent } from '@/data/park';
import { ADMIN_EMAIL, friendlyError, serverMode, supabase } from '@/lib/supabase';

type Store = ParkContent & {
  /** 'server' = 서버에서 불러옴, 'local' = 기기 안 모드(서버 미설정), 'offline' = 서버 연결 실패로 기본값 사용 */
  source: 'server' | 'local' | 'offline' | 'loading';
  /** 관리자 화면에서 고친 내용을 게시. 실패하면 사유 */
  publish: (next: ParkContent) => Promise<string | null>;
  reload: () => Promise<void>;
  adminUnlocked: boolean;
  /** 관리자 암호 확인. 실패하면 사유 */
  unlockAdmin: (password: string, email?: string) => Promise<string | null>;
  lockAdmin: () => Promise<void>;
  changePin: (current: string, next: string) => Promise<string | null>;
};

const ParkContentContext = createContext<Store | null>(null);

/** 서버에 저장된 내용을 기본값 위에 덮어씀 (새 항목이 생겨도 깨지지 않게) */
function merge(remote: Partial<ParkContent> | null | undefined): ParkContent {
  if (!remote || typeof remote !== 'object' || !remote.facility) return defaultContent;
  return {
    facility: { ...defaultContent.facility, ...remote.facility },
    courses: Array.isArray(remote.courses) && remote.courses.length ? remote.courses : defaultContent.courses,
    notices: Array.isArray(remote.notices) ? remote.notices : defaultContent.notices,
  };
}

async function isAdmin(): Promise<boolean> {
  if (!supabase) return false;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || auth.user.is_anonymous) return false;
  const { data } = await supabase.from('admins').select('user_id').eq('user_id', auth.user.id).maybeSingle();
  return !!data;
}

/**
 * 시설 정보·요금·공지·코스
 * - 서버 설정이 있으면: 누구나 읽고, 관리자 계정(이메일+암호, 서버 확인)만 저장
 * - 없으면: 기기 안 모드. 개발용 PIN(0000)으로 잠금
 */
export function ParkContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ParkContent>(defaultContent);
  const [source, setSource] = useState<Store['source']>(serverMode ? 'loading' : 'local');
  const [pin, setPin] = useState('0000');
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const fetchContent = () =>
    supabase
      ? supabase
          .from('site_content')
          .select('content')
          .eq('id', 1)
          .maybeSingle()
          .then(({ data, error }) => {
            if (error) return setSource('offline');
            setContent(merge(data?.content as Partial<ParkContent>));
            setSource('server');
          })
      : Promise.resolve();

  const reload = async () => {
    await fetchContent();
  };

  // 앱을 열 때 서버 내용을 불러오고, 이 기기가 관리자로 로그인되어 있는지 확인
  useEffect(() => {
    if (!supabase) return;
    fetchContent();
    isAdmin().then(setAdminUnlocked);
     
  }, []);

  const store: Store = {
    ...content,
    source,
    reload,
    publish: async (next) => {
      if (!supabase) {
        setContent(next);
        return null;
      }
      const { error } = await supabase.from('site_content').upsert({ id: 1, content: next });
      if (error) return friendlyError(error);
      setContent(next);
      return null;
    },
    adminUnlocked,
    unlockAdmin: async (password, email) => {
      if (!supabase) {
        const ok = password === pin;
        setAdminUnlocked(ok);
        return ok ? null : '암호가 맞지 않습니다.';
      }
      const { error } = await supabase.auth.signInWithPassword({ email: (email || ADMIN_EMAIL).trim(), password });
      if (error) return friendlyError(error);
      if (!(await isAdmin())) {
        await supabase.auth.signOut();
        return '관리자 권한이 없는 계정입니다.';
      }
      setAdminUnlocked(true);
      return null;
    },
    lockAdmin: async () => {
      setAdminUnlocked(false);
      if (supabase) await supabase.auth.signOut();
    },
    changePin: async (current, next) => {
      if (!supabase) {
        if (current !== pin) return '현재 암호가 맞지 않습니다.';
        if (!/^\d{4,8}$/.test(next)) return '새 암호는 숫자 4~8자리로 입력해 주세요.';
        setPin(next);
        return null;
      }
      if (next.length < 8) return '새 암호는 8자 이상으로 정해 주세요.';
      const { data } = await supabase.auth.getUser();
      const email = data.user?.email;
      if (!email) return '관리자로 로그인되어 있지 않습니다.';
      const check = await supabase.auth.signInWithPassword({ email, password: current });
      if (check.error) return '현재 암호가 맞지 않습니다.';
      const { error } = await supabase.auth.updateUser({ password: next });
      return error ? friendlyError(error) : null;
    },
  };

  return <ParkContentContext value={store}>{children}</ParkContentContext>;
}

export function useParkContent(): Store {
  const ctx = use(ParkContentContext);
  if (!ctx) throw new Error('useParkContent는 ParkContentProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
