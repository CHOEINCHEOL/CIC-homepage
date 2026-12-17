-- 로컬 시험용 권한 점검 (test-stub.sql → 마이그레이션 → 이 파일 순서). 실제 Supabase에는 실행하지 말 것
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','admin@x'),('00000000-0000-0000-0000-0000000000b1','u1'),('00000000-0000-0000-0000-0000000000b2','u2');
insert into public.admins values ('00000000-0000-0000-0000-00000000000a');
-- 2026-12-21(월) 휴장, 12-25 공휴일, 12-18(금) 14:00 강습 마감
update public.site_content set content = '{"facility":{"maxPerSlot":4,"closedWeekday":1,"seasonClosed":{"from":"03-01","to":"04-30"},"closedDates":[{"date":"2026-12-25"}],"blocks":[{"from":"2026-11-01","to":"2026-12-31","weekdays":[4,5],"start":"14:00","end":"16:00","reason":"강습"}]}}';
\echo '--- anon: read content OK, write blocked'
set role anon;
select count(*) as anon_read from public.site_content;
update public.site_content set content='{}' ; -- expect 0 rows / denied
select * from public.slot_counts('2026-12-19');
reset role;
\echo '--- user1 (not admin): cannot edit content'
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
update public.site_content set content='{}' returning id;
\echo 'reservations user1'
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-19','A','09:00',3) returning players;
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-19','B','10:00',1); -- same day 2nd -> unique error
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-21','A','09:00',1); -- monday
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-25','A','09:00',1); -- holiday
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-18','A','14:30',1); -- block
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-01','A','09:00',1); -- past
insert into public.reservations (user_id, play_date, course_id, tee_time, players) values ('00000000-0000-0000-0000-0000000000b2','2026-12-20','A','09:00',1); -- spoof other user
reset role;
\echo '--- user2: capacity'
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-19','A','09:00',2); -- 3+2>4
insert into public.reservations (play_date, course_id, tee_time, players) values ('2026-12-19','A','09:00',1) returning players; -- ok =4
select count(*) as user2_sees from public.reservations; -- only own: 1
delete from public.reservations where play_date='2026-12-19' and course_id='A' and players=3 returning id; -- other's: 0 rows
select * from public.slot_counts('2026-12-19');
update public.admins set user_id = user_id; -- no policy
insert into public.admins values ('00000000-0000-0000-0000-0000000000b2'); -- self-promote denied
reset role;
\echo '--- admin: edit content, see all, storage'
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select count(*) as admin_sees from public.reservations;
update public.site_content set content = jsonb_set(content,'{facility,maxPerSlot}','5') returning (content->'facility'->>'maxPerSlot') as max, updated_by;
insert into storage.objects (bucket_id, name) values ('park-photos','a.jpg') returning name;
reset role;
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into storage.objects (bucket_id, name) values ('park-photos','evil.jpg'); -- denied
select private.check_reservation(); -- not callable
reset role;
