-- Kusina Pickle Club: player features (phase 3).
-- Adds venues, per-weekday court hours, court photos, avatars, the contact inbox
-- and the SECURITY DEFINER RPCs players use to book, join and cancel.
-- Run after 0001. Not re-runnable.

set search_path = public, extensions;

-- ---------------------------------------------------------------- tables --

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  address text not null default '',
  description text not null default '',
  created_at timestamptz not null default now()
);

-- Existing courts move into this default venue; admins can add more later.
insert into public.venues (id, name, address, description) values
  ('a0000000-0000-4000-8000-000000000001', 'Kusina Pickle Club',
   '', 'Our home courts for rentals and Open Play.');

alter table public.courts
  add column venue_id uuid not null default 'a0000000-0000-4000-8000-000000000001'
    references public.venues (id) on delete restrict,
  add column description text not null default '';

create index courts_venue_id_idx on public.courts (venue_id);

-- weekday follows Postgres extract(dow): 0 = Sunday ... 6 = Saturday (Manila calendar).
create table public.court_hours (
  court_id uuid not null references public.courts (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  open_time time not null,
  close_time time not null,
  is_closed boolean not null default false,
  primary key (court_id, weekday),
  check (close_time > open_time)
);

create table public.court_photos (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort_order integer not null default 0
);
create index court_photos_court_id_idx on public.court_photos (court_id, sort_order);

alter table public.profiles add column avatar_url text;

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  email text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read')),
  created_at timestamptz not null default now()
);

-- New courts get a 7-day schedule copied from open_time / close_time.
create function public.seed_court_hours()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.court_hours (court_id, weekday, open_time, close_time)
  select new.id, d, new.open_time, new.close_time from generate_series(0, 6) as d
  on conflict do nothing;
  return new;
end;
$$;

create trigger courts_seed_hours
  after insert on public.courts
  for each row execute function public.seed_court_hours();

insert into public.court_hours (court_id, weekday, open_time, close_time)
select c.id, d, c.open_time, c.close_time
from public.courts c, generate_series(0, 6) as d;

-- ------------------------------------------------------ privileges + RLS --

revoke all on public.venues, public.court_hours, public.court_photos, public.contact_messages
  from anon, authenticated;
grant select on public.venues, public.court_hours, public.court_photos to anon, authenticated;
grant insert, update, delete on public.venues, public.court_hours, public.court_photos to authenticated;
grant select, update, delete on public.contact_messages to authenticated;

alter table public.venues enable row level security;
alter table public.court_hours enable row level security;
alter table public.court_photos enable row level security;
alter table public.contact_messages enable row level security;

create policy venues_select_all on public.venues
  for select to anon, authenticated using (true);
create policy venues_admin_all on public.venues
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy court_hours_select_all on public.court_hours
  for select to anon, authenticated using (true);
create policy court_hours_admin_all on public.court_hours
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy court_photos_select_all on public.court_photos
  for select to anon, authenticated using (true);
create policy court_photos_admin_all on public.court_photos
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Inbox: admin only. Visitors write through submit_contact_message().
create policy contact_messages_admin_all on public.contact_messages
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ------------------------------------------------------------------ RPCs --
-- All run as the definer with an empty search_path and check auth.uid() themselves.

create function public.new_receipt_code()
returns text
language sql
volatile
set search_path = ''
as $$ select 'KPC-' || upper(substr(md5(gen_random_uuid()::text), 1, 8)) $$;

create function public.book_court(p_court_id uuid, p_start timestamptz, p_end timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_court public.courts;
  v_hours integer;
  v_open time;
  v_close time;
  v_closed boolean;
  v_ls timestamp;
  v_le timestamp;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if p_end <= p_start
     or extract(epoch from p_start)::bigint % 3600 <> 0
     or extract(epoch from p_end)::bigint % 3600 <> 0
     or p_end - p_start > interval '4 hours' then
    raise exception 'invalid_duration';
  end if;
  v_hours := (extract(epoch from (p_end - p_start)) / 3600)::integer;

  if p_start <= now() then
    raise exception 'in_the_past';
  end if;

  -- Per-court row lock serialises concurrent bookings for the same court.
  select * into v_court from public.courts where id = p_court_id for update;
  if not found or v_court.status <> 'active' then
    raise exception 'court_unavailable';
  end if;

  v_ls := p_start at time zone 'Asia/Manila';
  v_le := p_end at time zone 'Asia/Manila';
  select h.open_time, h.close_time, h.is_closed into v_open, v_close, v_closed
  from public.court_hours h
  where h.court_id = p_court_id and h.weekday = extract(dow from v_ls)::smallint;
  if not found or v_closed
     or v_le::date <> v_ls::date
     or v_ls::time < v_open or v_le::time > v_close then
    raise exception 'outside_hours';
  end if;

  if exists (
       select 1 from public.court_blocks b
       where b.court_id = p_court_id
         and tstzrange(b.start_time, b.end_time, '[)') && tstzrange(p_start, p_end, '[)'))
     or exists (
       select 1 from public.open_plays o
       where o.court_id = p_court_id and o.status <> 'cancelled'
         and tstzrange(o.start_time, o.end_time, '[)') && tstzrange(p_start, p_end, '[)')) then
    raise exception 'slot_unavailable';
  end if;

  begin
    insert into public.bookings (court_id, user_id, start_time, end_time, status, total_amount)
    values (p_court_id, v_uid, p_start, p_end, 'pending', v_court.hourly_rate * v_hours)
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'slot_unavailable';
  end;

  insert into public.receipts (reference_code, user_id, booking_id, amount)
  values (public.new_receipt_code(), v_uid, v_id, v_court.hourly_rate * v_hours);

  return v_id;
end;
$$;

create function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_b public.bookings;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select * into v_b from public.bookings where id = p_booking_id for update;
  if not found or v_b.user_id <> v_uid then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_b.status not in ('pending', 'approved') or v_b.start_time <= now() then
    raise exception 'not_cancellable';
  end if;
  update public.bookings set status = 'cancelled' where id = p_booking_id;
end;
$$;

create function public.join_open_play(p_open_play_id uuid, p_slots integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_op public.open_plays;
  v_taken integer;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_slots is null or p_slots not between 1 and 4 then
    raise exception 'invalid_slots';
  end if;

  -- Row lock on the session serialises joins so capacity cannot be oversold.
  select * into v_op from public.open_plays where id = p_open_play_id for update;
  if not found or v_op.status <> 'open' or v_op.end_time <= now() then
    raise exception 'not_open';
  end if;

  if exists (
    select 1 from public.open_play_entries
    where open_play_id = p_open_play_id and user_id = v_uid and status = 'joined') then
    raise exception 'already_joined';
  end if;

  select coalesce(sum(slots_reserved), 0) into v_taken
  from public.open_play_entries where open_play_id = p_open_play_id and status = 'joined';
  if v_taken + p_slots > v_op.max_players then
    raise exception 'not_enough_spots';
  end if;

  insert into public.open_play_entries (open_play_id, user_id, slots_reserved)
  values (p_open_play_id, v_uid, p_slots) returning id into v_id;

  insert into public.receipts (reference_code, user_id, open_play_entry_id, amount)
  values (public.new_receipt_code(), v_uid, v_id, v_op.fee * p_slots);

  return v_id;
end;
$$;

create function public.leave_open_play(p_entry_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_e public.open_play_entries;
  v_op public.open_plays;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select * into v_e from public.open_play_entries where id = p_entry_id for update;
  if not found or v_e.user_id <> v_uid then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into v_op from public.open_plays where id = v_e.open_play_id;
  if v_e.status <> 'joined' or v_op.start_time <= now() then
    raise exception 'not_cancellable';
  end if;
  update public.open_play_entries set status = 'cancelled' where id = p_entry_id;
end;
$$;

-- Busy ranges for one Manila calendar day. No user data: safe for anyone.
create function public.court_busy(p_court_id uuid, p_day date)
returns table (kind text, label text, start_time timestamptz, end_time timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with d as (
    select tstzrange(p_day::timestamp at time zone 'Asia/Manila',
                     (p_day + 1)::timestamp at time zone 'Asia/Manila', '[)') as r
  )
  select 'booking'::text, 'Booked'::text, b.start_time, b.end_time
  from public.bookings b, d
  where b.court_id = p_court_id and b.status in ('pending', 'approved')
    and tstzrange(b.start_time, b.end_time, '[)') && d.r
  union all
  select 'open_play', o.title, o.start_time, o.end_time
  from public.open_plays o, d
  where o.court_id = p_court_id and o.status <> 'cancelled'
    and tstzrange(o.start_time, o.end_time, '[)') && d.r
  union all
  select 'block', coalesce(nullif(k.reason, ''), 'Unavailable'), k.start_time, k.end_time
  from public.court_blocks k, d
  where k.court_id = p_court_id
    and tstzrange(k.start_time, k.end_time, '[)') && d.r
  order by 3
$$;

-- First names only, so a public roster does not expose full names.
create function public.open_play_roster(p_open_play_id uuid)
returns table (display_name text, slots_reserved integer)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Player'), e.slots_reserved
  from public.open_play_entries e
  join public.profiles p on p.id = e.user_id
  where e.open_play_id = p_open_play_id and e.status = 'joined'
  order by e.created_at
$$;

create function public.open_play_taken()
returns table (open_play_id uuid, taken integer)
language sql
stable
security definer
set search_path = ''
as $$
  select e.open_play_id, sum(e.slots_reserved)::integer
  from public.open_play_entries e
  where e.status = 'joined'
  group by e.open_play_id
$$;

create function public.submit_contact_message(p_name text, p_email text, p_message text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  p_name := trim(coalesce(p_name, ''));
  p_email := trim(coalesce(p_email, ''));
  p_message := trim(coalesce(p_message, ''));
  if length(p_name) not between 1 and 100
     or length(p_email) not between 3 and 254 or position('@' in p_email) = 0
     or length(p_message) not between 1 and 2000 then
    raise exception 'invalid_message';
  end if;
  insert into public.contact_messages (user_id, name, email, message)
  values ((select auth.uid()), p_name, p_email, p_message) returning id into v_id;
  return v_id;
end;
$$;

-- Lock down execution: players only, except the read-only and contact helpers.
revoke execute on function
  public.new_receipt_code(),
  public.seed_court_hours(),
  public.book_court(uuid, timestamptz, timestamptz),
  public.cancel_booking(uuid),
  public.join_open_play(uuid, integer),
  public.leave_open_play(uuid),
  public.court_busy(uuid, date),
  public.open_play_roster(uuid),
  public.open_play_taken(),
  public.submit_contact_message(text, text, text)
from public, anon, authenticated;

grant execute on function
  public.book_court(uuid, timestamptz, timestamptz),
  public.cancel_booking(uuid),
  public.join_open_play(uuid, integer),
  public.leave_open_play(uuid)
to authenticated;

grant execute on function
  public.court_busy(uuid, date),
  public.open_play_roster(uuid),
  public.open_play_taken(),
  public.submit_contact_message(text, text, text)
to anon, authenticated;
