-- LOCAL TEST LANG (sariling Postgres na walang Supabase). Huwag patakbuhin sa totoong project.
\set ON_ERROR_STOP on
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to authenticated, anon;
\i supabase/schema.sql

insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-00000000000c');
insert into profiles (id, display_name, avatar, role, account_type, topic, country_code, province_code, visible, id_status)
select id, 'User', 'x', 'listen', 'personal', 'trabaho', 'PH', 'CAV', true, 'verified' from auth.users;
insert into private_profiles select id, '1990-01-01', 'secret' from auth.users;

create function public.must_fail(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then return; end;
  raise exception 'DAPAT NABIGO: %', q;
end $$;
create function public.must(ok boolean, label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', label; end if; end $$;

set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
select must((select count(*) from profiles) = 1, 'sariling profile lang');
select must((select count(*) from private_profiles) = 1, 'sariling private data lang');
select must((select count(*) from map_users()) = 2, 'nakikita ang iba sa mapa');
select must((select bool_and(address is null) from map_users()), 'nakatago ang address');
select must_fail($q$ update profiles set id_status = 'verified' $q$);
insert into chat_requests (to_id) values ('00000000-0000-0000-0000-00000000000b');
select must_fail($q$ insert into messages (request_id, body) select id, 'maaga' from chat_requests $q$);
update chat_requests set status = 'accepted';
select must((select status from chat_requests) = 'pending', 'hindi ma-accept ng nagpadala');

set test.uid = '00000000-0000-0000-0000-00000000000b';
update chat_requests set status = 'accepted';
insert into messages (request_id, body) select id, 'hello' from chat_requests;

set test.uid = '00000000-0000-0000-0000-00000000000c';
select must((select count(*) from messages) = 0, 'hindi nababasa ng iba ang chat');
select must_fail($q$ insert into messages (request_id, sender_id, body) values (gen_random_uuid(), auth.uid(), 'x') $q$);

set test.uid = '00000000-0000-0000-0000-00000000000a';
select must((select count(*) from messages) = 1, 'nababasa ng kasali');
insert into blocks (blocked_id) values ('00000000-0000-0000-0000-00000000000b');
select must((select count(*) from messages) = 0, 'nakatago pagkatapos i-block');
select must((select count(*) from map_users()) = 1, 'wala sa mapa ang na-block');
reset role;
\echo ALL RLS TESTS PASSED
