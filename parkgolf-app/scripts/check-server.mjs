// 서버(Supabase) 연결 점검. 실행: npm run check-server  (.env 값을 사용함)
// 데이터를 바꾸지 않음. 단, 예약 차단 시험을 위해 익명 이용자 1명이 Authentication > Users에 생김.
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
const rows = [];
const add = (item, ok, note = '') => rows.push({ item, ok, note });

function keyRole(k) {
  if (k.startsWith('sb_publishable_')) return 'publishable';
  if (k.startsWith('sb_secret_')) return 'secret';
  try {
    return JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString()).role ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

function finish() {
  console.log('\n영암 파크골프장 서버 점검 결과\n');
  for (const r of rows) console.log(`${r.ok ? '정상' : '문제'}  ${r.item}${r.note ? `  (${r.note})` : ''}`);
  const bad = rows.filter((r) => !r.ok).length;
  console.log(bad ? `\n문제 ${bad}건. 위 문구를 그대로 알려 주세요.` : '\n모두 정상입니다.');
  process.exit(bad ? 1 : 0);
}

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) || url.includes('xxxx')) {
  add('.env 주소', false, 'EXPO_PUBLIC_SUPABASE_URL에 실제 프로젝트 주소를 넣으세요');
  finish();
}
const role = keyRole(key);
if (role === 'secret' || role === 'service_role') {
  add('.env 키', false, '비밀 키가 들어 있습니다. 즉시 지우고 공개용(anon/publishable) 키로 바꾸세요');
  finish();
}
if (!['publishable', 'anon'].includes(role)) {
  add('.env 키', false, 'EXPO_PUBLIC_SUPABASE_KEY에 anon public 또는 publishable 키를 넣으세요');
  finish();
}
add('.env 주소·키 형식', true, `키 종류: ${role}`);

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

// 1. 안내 내용 읽기
const { data: content, error: e1 } = await sb.from('site_content').select('content').eq('id', 1).maybeSingle();
if (e1 && /fetch failed|network|ENOTFOUND/i.test(e1.message)) {
  add('서버 접속', false, '주소가 맞는지, 인터넷이 연결되어 있는지 확인하세요');
  finish();
}
if (e1 || !content) add('안내 내용 읽기', false, e1?.message ?? '2단계 SQL을 다시 실행하세요');
else {
  const published = Object.keys(content.content ?? {}).length > 0;
  add('안내 내용 읽기', true);
  add('관리자 게시 여부', published, published ? '' : '관리자 메뉴에서 "저장하고 게시하기"를 한 번 누르세요. 그 전에는 월요일 휴장 등이 서버에서 막히지 않음');
}

// 2. 로그인 없이 안내 내용 고치기 → 막혀야 정상
const { data: upd, error: e2 } = await sb.from('site_content').update({ content: {} }).eq('id', 1).select();
add('로그인 없이 안내 내용 수정 차단', !!e2 || (upd ?? []).length === 0);

// 3. 관리자 명단 엿보기 → 0건이어야 정상
const { data: adm, error: e3 } = await sb.from('admins').select('user_id');
add('관리자 명단 비공개', !!e3 || (adm ?? []).length === 0);

// 4. 남은 자리 조회
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const { error: e4 } = await sb.rpc('slot_counts', { p_date: today });
add('남은 자리 조회', !e4, e4?.message ?? '');

// 5. 익명 로그인
const { data: auth, error: e5 } = await sb.auth.signInAnonymously();
if (e5 || !auth?.user) {
  add('이용자 익명 로그인', false, e5?.message?.includes('disabled') ? '3단계 Anonymous sign-ins를 켜세요' : (e5?.message ?? ''));
  finish();
}
add('이용자 익명 로그인', true);

// 6. 지난 날짜 예약 → 서버가 막아야 정상 (데이터 안 생김)
const yesterday = new Date(Date.now() + 9 * 3600e3 - 86400e3).toISOString().slice(0, 10);
const { error: e6 } = await sb.from('reservations').insert({ play_date: yesterday, course_id: 'A', tee_time: '09:00', players: 1 });
add('지난 날짜 예약 차단', !!e6 && e6.message.includes('지난'), e6 ? '' : '예약이 들어갔습니다. 2단계 SQL을 다시 실행하세요');

// 7. 남의 이름으로 예약 → 막혀야 정상
const { error: e7 } = await sb.from('reservations').insert({ user_id: '00000000-0000-0000-0000-000000000000', play_date: today, course_id: 'A', tee_time: '23:00', players: 1 });
add('남의 이름 예약 차단', !!e7);

// 8. 남의 예약 보기 → 자기 것만
const { data: mine, error: e8 } = await sb.from('reservations').select('user_id');
add('남의 예약 비공개', !e8 && (mine ?? []).every((r) => r.user_id === auth.user.id));

// 9. 사진 저장소에 올리기 → 관리자만 가능
const { error: e9 } = await sb.storage.from('park-photos').upload(`check-${Date.now()}.txt`, new Blob(['x']), { contentType: 'text/plain' });
add('일반 이용자 사진 올리기 차단', !!e9);

await sb.auth.signOut();
finish();
