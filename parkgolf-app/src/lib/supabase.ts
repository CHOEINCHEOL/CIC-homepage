import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * 서버(Supabase) 연결 설정 — 프로젝트 폴더의 .env 파일에 적음 (.env.example 참고)
 *   EXPO_PUBLIC_SUPABASE_URL   : 프로젝트 주소
 *   EXPO_PUBLIC_SUPABASE_KEY   : publishable(공개용) 키. service_role/secret 키는 절대 넣지 말 것
 *   EXPO_PUBLIC_ADMIN_EMAIL    : 관리자 계정 이메일 (관리자는 암호만 입력)
 * 값이 없으면 앱은 '기기 안 모드'로 작동함 (데이터가 그 기기에만 저장).
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
export const ADMIN_EMAIL = process.env.EXPO_PUBLIC_ADMIN_EMAIL ?? '';

const isServerRender = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: isServerRender ? undefined : AsyncStorage,
          autoRefreshToken: !isServerRender,
          persistSession: !isServerRender,
          detectSessionInUrl: false,
        },
      })
    : null;

export const serverMode = supabase !== null;

// 앱이 화면에 있을 때만 로그인 토큰 자동 갱신 (Supabase React Native 권장 방식)
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** 서버 오류를 이용자에게 보여줄 말로 바꿈 */
export function friendlyError(e: { code?: string; message?: string } | null | undefined): string {
  if (!e) return '알 수 없는 오류가 발생했습니다.';
  if (e.code === '23505') return '같은 날짜에는 1건만 예약할 수 있습니다.';
  if (e.code === 'P0001' && e.message) return e.message;
  if (e.code === '42501') return '권한이 없습니다. 관리자 로그인을 확인해 주세요.';
  if (e.message?.includes('Invalid login credentials')) return '암호가 맞지 않습니다.';
  if (e.message?.includes('Anonymous sign-ins are disabled')) return '서버에서 익명 로그인이 꺼져 있습니다. 관리자에게 알려 주세요.';
  if (e.message?.toLowerCase().includes('network') || e.message?.includes('Failed to fetch')) return '인터넷 연결을 확인해 주세요.';
  return e.message ?? '오류가 발생했습니다.';
}
