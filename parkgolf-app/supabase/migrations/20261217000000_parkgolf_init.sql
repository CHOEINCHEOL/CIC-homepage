-- 영암 파크골프장 앱: 공개 안내 내용, 관리자, 예약, 사진 저장소
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행하면 됨.
-- 여러 번 실행해도 안전함 (이미 있는 것은 건너뛰거나 새로 고침). 맨 아래 결과표에서 설치 상태를 확인함.

-- ─────────────────────────────────────────────
-- 0. 비공개 스키마 (Data API로 노출되지 않음)
-- ─────────────────────────────────────────────
create schema if not exists private;
revoke all on schema private from public;

-- ─────────────────────────────────────────────
-- 1. 관리자 명단
--    사용자 추가는 SQL Editor에서만:
--    insert into public.admins (user_id) select id from auth.users where email = '관리자 이메일';
-- ─────────────────────────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

-- 로그인한 사람은 자기 자신이 관리자인지만 볼 수 있음
drop policy if exists "admins: read own row" on public.admins;
create policy "admins: read own row" on public.admins
  for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.admins to authenticated;

-- ─────────────────────────────────────────────
-- 2. 공개 안내 내용 (시설정보·요금·공지·코스) : 한 줄(JSON)
-- ─────────────────────────────────────────────
create table if not exists public.site_content (
  id smallint primary key default 1 check (id = 1),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.site_content enable row level security;

insert into public.site_content (id, content) values (1, '{}'::jsonb)
  on conflict (id) do nothing;

drop policy if exists "site_content: anyone can read" on public.site_content;
create policy "site_content: anyone can read" on public.site_content
  for select to anon, authenticated
  using (true);

drop policy if exists "site_content: admins insert" on public.site_content;
create policy "site_content: admins insert" on public.site_content
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy if exists "site_content: admins update" on public.site_content;
create policy "site_content: admins update" on public.site_content
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;

create or replace function private.touch_site_content()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

drop trigger if exists site_content_touch on public.site_content;
create trigger site_content_touch
  before insert or update on public.site_content
  for each row execute function private.touch_site_content();

-- ─────────────────────────────────────────────
-- 3. 예약
--    이용자는 앱에서 익명 로그인(Anonymous sign-in) 후 예약함.
-- ─────────────────────────────────────────────
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  play_date date not null,
  course_id text not null check (char_length(course_id) between 1 and 10),
  tee_time time not null,
  players smallint not null check (players between 1 and 8),
  created_at timestamptz not null default now(),
  constraint reservations_one_per_day unique (user_id, play_date)
);
create index if not exists reservations_slot_idx on public.reservations (play_date, course_id, tee_time);
alter table public.reservations enable row level security;

drop policy if exists "reservations: read own or admin" on public.reservations;
create policy "reservations: read own or admin" on public.reservations
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
  );

drop policy if exists "reservations: insert own" on public.reservations;
create policy "reservations: insert own" on public.reservations
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "reservations: cancel own future or admin" on public.reservations;
create policy "reservations: cancel own future or admin" on public.reservations
  for delete to authenticated
  using (
    ((select auth.uid()) = user_id and play_date >= (now() at time zone 'Asia/Seoul')::date)
    or exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
  );

grant select, insert, delete on public.reservations to authenticated;

-- 예약 규칙 검사 (정원·휴장·마감·지난 시간). 다른 사람 예약을 세어야 하므로 definer로 실행.
-- private 스키마에 있어 API로 직접 부를 수 없고, 트리거로만 실행됨.
create or replace function private.check_reservation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  f jsonb;
  max_per_slot int;
  kst_now timestamp := now() at time zone 'Asia/Seoul';
  booked int;
  b jsonb;
  md text := to_char(new.play_date, 'MM-DD');
  dow int := extract(dow from new.play_date)::int;
begin
  select content -> 'facility' into f from public.site_content where id = 1;
  f := coalesce(f, '{}'::jsonb);
  max_per_slot := coalesce((f ->> 'maxPerSlot')::int, 4);

  if new.play_date + new.tee_time <= kst_now then
    raise exception '이미 지난 시간입니다.' using errcode = 'P0001';
  end if;
  if new.play_date > kst_now::date + 7 then
    raise exception '오늘부터 7일 안에서만 예약할 수 있습니다.' using errcode = 'P0001';
  end if;

  -- 휴장: 정기 요일, 매년 휴장 기간, 공휴일·임시 휴장일
  if f ? 'closedWeekday' and jsonb_typeof(f -> 'closedWeekday') = 'number'
     and (f ->> 'closedWeekday')::int = dow then
    raise exception '휴장일입니다.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(f -> 'seasonClosed') = 'object'
     and md between f -> 'seasonClosed' ->> 'from' and f -> 'seasonClosed' ->> 'to' then
    raise exception '정기 휴장 기간입니다.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from jsonb_array_elements(coalesce(f -> 'closedDates', '[]'::jsonb)) c
    where c ->> 'date' = to_char(new.play_date, 'YYYY-MM-DD')
  ) then
    raise exception '휴장일입니다.' using errcode = 'P0001';
  end if;

  -- 일반 예약 마감 시간 (강습 등)
  for b in select * from jsonb_array_elements(coalesce(f -> 'blocks', '[]'::jsonb)) loop
    if to_char(new.play_date, 'YYYY-MM-DD') between b ->> 'from' and b ->> 'to'
       and (b -> 'weekdays') @> to_jsonb(dow)
       and new.tee_time >= (b ->> 'start')::time and new.tee_time < (b ->> 'end')::time then
      raise exception '이 시간은 일반 예약이 마감되었습니다. (%)', b ->> 'reason' using errcode = 'P0001';
    end if;
  end loop;

  -- 정원: 같은 시간대 동시 예약을 막기 위해 잠금 후 계산
  perform pg_advisory_xact_lock(hashtext(new.play_date::text || '|' || new.course_id || '|' || new.tee_time::text));
  select coalesce(sum(r.players), 0) into booked
    from public.reservations r
   where r.play_date = new.play_date and r.course_id = new.course_id and r.tee_time = new.tee_time;
  if booked + new.players > max_per_slot then
    raise exception '남은 자리가 부족합니다. (남은 자리 %명)', greatest(max_per_slot - booked, 0) using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.check_reservation() from public;

drop trigger if exists reservations_check on public.reservations;
create trigger reservations_check
  before insert on public.reservations
  for each row execute function private.check_reservation();

-- 날짜별 시간대 예약 인원 (이름·연락처 없이 합계만 공개)
create or replace function public.slot_counts(p_date date)
returns table (course_id text, tee_time text, booked int)
language sql
stable
security definer
set search_path = ''
as $$
  select r.course_id, to_char(r.tee_time, 'HH24:MI'), sum(r.players)::int
    from public.reservations r
   where r.play_date = p_date
   group by r.course_id, r.tee_time;
$$;

revoke all on function public.slot_counts(date) from public;
grant execute on function public.slot_counts(date) to anon, authenticated;

-- ─────────────────────────────────────────────
-- 4. 사진 저장소 (공지·코스 사진). 누구나 보기, 관리자만 올리기
-- ─────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('park-photos', 'park-photos', true)
on conflict (id) do nothing;

drop policy if exists "park-photos: admins read" on storage.objects;
create policy "park-photos: admins read" on storage.objects
  for select to authenticated
  using (bucket_id = 'park-photos' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy if exists "park-photos: admins upload" on storage.objects;
create policy "park-photos: admins upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'park-photos' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy if exists "park-photos: admins update" on storage.objects;
create policy "park-photos: admins update" on storage.objects
  for update to authenticated
  using (bucket_id = 'park-photos' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (bucket_id = 'park-photos' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy if exists "park-photos: admins delete" on storage.objects;
create policy "park-photos: admins delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'park-photos' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

-- ─────────────────────────────────────────────
-- 5. 설치 확인 (결과표에 '정상' 4줄이 보이면 완료)
-- ─────────────────────────────────────────────
select item as "확인 항목", case when ok then '정상' else '없음' end as "결과"
from (values
  ('관리자 명단 (admins)', to_regclass('public.admins') is not null),
  ('안내 내용 (site_content)', exists (select 1 from public.site_content where id = 1)),
  ('예약 (reservations)', to_regclass('public.reservations') is not null),
  ('사진 저장소 (park-photos)', exists (select 1 from storage.buckets where id = 'park-photos'))
) as t(item, ok);
