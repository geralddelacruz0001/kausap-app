-- Kausap: database schema na may Row Level Security (RLS).
-- Patakbuhin sa Supabase SQL Editor. Ang server ang totoong nagpapatupad ng security.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 2 and 30),
  avatar text not null check (char_length(avatar) <= 200),
  role text not null check (role in ('share','listen')),
  account_type text not null check (account_type in ('personal','business')),
  topic text not null check (topic in ('trabaho','pamilya','pag-ibig','pera','pag-aaral','iba pa')),
  country_code text not null,
  province_code text,
  visible boolean not null default false,
  show_address boolean not null default false,
  id_status text not null default 'pending' check (id_status in ('pending','verified')),
  check (not show_address or account_type = 'business')
);

create table public.private_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  birthdate date not null,
  address text check (char_length(address) <= 200)
);

create table public.chat_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create unique index one_open_request on public.chat_requests
  (least(from_id, to_id), greatest(from_id, to_id)) where status <> 'declined';

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.chat_requests(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  sent_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  primary key (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('pambabastos','scam','menor de edad','iba pa')),
  created_at timestamptz not null default now()
);

-- Mga helper (security definer para makita ang blocks nang hindi inilalantad)
create function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create function public.is_verified(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  -- Kailangan ding may birthdate (dumaan sa 18+ check).
  select exists (select 1 from public.profiles p join public.private_profiles pp on pp.id = p.id
    where p.id = u and p.id_status = 'verified');
$$;

-- 18+ lang
create function public.check_adult() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.birthdate > (current_date - interval '18 years') then
    raise exception 'Para sa 18 pataas lang';
  end if;
  return new;
end $$;
create trigger adult_only before insert or update on public.private_profiles
  for each row execute function public.check_adult();

-- Server-side rate limit
create function public.limit_messages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.messages
      where sender_id = new.sender_id and sent_at > now() - interval '30 seconds') >= 20 then
    raise exception 'RATE_LIMITED';
  end if;
  new.sent_at := now();
  return new;
end $$;
create trigger messages_rate before insert on public.messages
  for each row execute function public.limit_messages();

create function public.limit_requests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.chat_requests
      where from_id = new.from_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'RATE_LIMITED';
  end if;
  new.created_at := now();
  return new;
end $$;
create trigger requests_rate before insert on public.chat_requests
  for each row execute function public.limit_requests();

-- Pahintulot: alisin lahat, saka ibigay lang ang kailangan
revoke all on public.profiles, public.private_profiles, public.chat_requests,
  public.messages, public.blocks, public.reports from anon, authenticated;

grant select on public.profiles to authenticated;
-- Walang id_status dito: ang verification webhook (service_role) lang ang pwedeng magbago nito.
grant insert (id, display_name, avatar, role, account_type, topic, country_code, province_code, visible, show_address)
  on public.profiles to authenticated;
grant update (display_name, avatar, role, topic, country_code, province_code, visible, show_address)
  on public.profiles to authenticated;
grant select, insert on public.private_profiles to authenticated;
grant update (address) on public.private_profiles to authenticated;
grant select on public.chat_requests to authenticated;
grant insert (to_id) on public.chat_requests to authenticated;
grant update (status) on public.chat_requests to authenticated;
grant select on public.messages to authenticated;
grant insert (request_id, body) on public.messages to authenticated;
grant select, delete on public.blocks to authenticated;
grant insert (blocked_id) on public.blocks to authenticated;
grant insert (reported_id, reason) on public.reports to authenticated;

alter table public.profiles enable row level security;
alter table public.private_profiles enable row level security;
alter table public.chat_requests enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- Sariling profile lang ang direktang mababasa. Ang iba ay dadaan sa map_users().
create policy own_select on public.profiles for select to authenticated using (id = auth.uid());
create policy own_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy own_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy own_private on public.private_profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy see_requests on public.chat_requests for select to authenticated
  using (auth.uid() in (from_id, to_id) and not public.is_blocked(from_id, to_id));
create policy send_request on public.chat_requests for insert to authenticated
  with check (from_id = auth.uid() and public.is_verified(auth.uid())
    and not public.is_blocked(from_id, to_id));
create policy answer_request on public.chat_requests for update to authenticated
  using (to_id = auth.uid() and status = 'pending' and public.is_verified(auth.uid())
    and not public.is_blocked(from_id, to_id))
  with check (to_id = auth.uid() and status in ('accepted','declined'));

create policy read_messages on public.messages for select to authenticated
  using (exists (select 1 from public.chat_requests r where r.id = request_id
    and auth.uid() in (r.from_id, r.to_id) and not public.is_blocked(r.from_id, r.to_id)));
create policy send_message on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_verified(auth.uid())
    and exists (select 1 from public.chat_requests r where r.id = request_id
      and r.status = 'accepted' and auth.uid() in (r.from_id, r.to_id)
      and not public.is_blocked(r.from_id, r.to_id)));

create policy own_blocks on public.blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy file_report on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

-- Ang tanging paraan para makita ang ibang users sa mapa. Walang coordinates o province code
-- na lumalabas: proximity lang, at ang app ang maglalagay ng pin ayon dito.
create function public.map_users()
returns table (id uuid, display_name text, avatar text, role text, account_type text,
  topic text, country_code text, proximity text, address text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.avatar, p.role, p.account_type, p.topic, p.country_code,
    case when p.country_code <> me.country_code then 'abroad'
         when p.province_code = me.province_code then 'same_province'
         else 'same_country' end,
    case when p.account_type = 'business' and p.show_address then pp.address end
  from public.profiles me
  join public.profiles p on p.id <> me.id
  left join public.private_profiles pp on pp.id = p.id
  where me.id = auth.uid() and p.visible and p.id_status = 'verified'
    and not public.is_blocked(me.id, p.id)
  limit 500;
$$;
revoke all on function public.map_users() from public, anon;
grant execute on function public.map_users() to authenticated;
