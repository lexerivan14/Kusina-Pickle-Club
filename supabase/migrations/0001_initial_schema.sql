-- Kusina Pickle Club: initial schema, RLS and auth trigger.
-- Run in the Supabase SQL editor or via `npm run db:reset`.
-- Timezone for business rules is Asia/Manila; timestamps are stored as timestamptz.

create extension if not exists btree_gist with schema extensions;
-- Lets the EXCLUDE constraint below resolve the btree_gist operator classes.
set search_path = public, extensions;

-- ---------------------------------------------------------------- tables --

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'player' check (role in ('player', 'admin')),
  created_at timestamptz not null default now()
);

create table public.courts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  surface_type text not null,
  hourly_rate numeric(10, 2) not null check (hourly_rate >= 0),
  status text not null default 'active' check (status in ('active', 'maintenance')),
  image_url text,
  open_time time not null default '06:00',
  close_time time not null default '22:00',
  check (close_time > open_time)
);

create table public.court_blocks (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  check (end_time > start_time)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  -- Half-open [start, end): back-to-back bookings are allowed.
  constraint bookings_no_overlap exclude using gist (
    court_id with =,
    tstzrange(start_time, end_time, '[)') with &&
  ) where (status in ('pending', 'approved'))
);

create table public.open_plays (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id) on delete cascade,
  title text not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  max_players integer not null check (max_players > 0),
  fee numeric(10, 2) not null default 0 check (fee >= 0),
  status text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  check (end_time > start_time)
);

create table public.open_play_entries (
  id uuid primary key default gen_random_uuid(),
  open_play_id uuid not null references public.open_plays (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  slots_reserved integer not null default 1 check (slots_reserved > 0),
  status text not null default 'joined' check (status in ('joined', 'cancelled')),
  created_at timestamptz not null default now()
);

create unique index open_play_entries_one_active_per_user
  on public.open_play_entries (open_play_id, user_id)
  where status = 'joined';

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid references public.bookings (id),
  open_play_entry_id uuid references public.open_play_entries (id),
  amount numeric(10, 2) not null check (amount >= 0),
  issued_at timestamptz not null default now(),
  -- A receipt is for exactly one thing.
  check (num_nonnulls(booking_id, open_play_entry_id) = 1)
);

create index bookings_user_id_idx on public.bookings (user_id);
create index open_play_entries_user_id_idx on public.open_play_entries (user_id);
create index open_play_entries_open_play_id_idx on public.open_play_entries (open_play_id);
create index receipts_user_id_idx on public.receipts (user_id);
create index court_blocks_court_id_idx on public.court_blocks (court_id);
create index open_plays_court_id_idx on public.open_plays (court_id);

-- ------------------------------------------------------------- functions --

-- Admin check used by every policy. SECURITY DEFINER so it can read profiles
-- without recursing into profiles' own RLS.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Every new auth user gets a player profile. Role is never read from user metadata.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Players may edit their name, never their role or email. Calls without a
-- JWT user (SQL editor, service role, migrations) are not restricted.
create function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email or new.id <> old.id)
     and (select auth.uid()) is not null
     and not public.is_admin() then
    raise exception 'not allowed to change role, email or id'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------ privileges --
-- RLS is the gate; table grants stay narrow for anonymous visitors.

revoke all on all tables in schema public from anon, authenticated;
grant select on public.courts, public.open_plays to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ------------------------------------------------------------------- RLS --

alter table public.profiles enable row level security;
alter table public.courts enable row level security;
alter table public.court_blocks enable row level security;
alter table public.bookings enable row level security;
alter table public.open_plays enable row level security;
alter table public.open_play_entries enable row level security;
alter table public.receipts enable row level security;

-- profiles: a player sees and edits only their own row (role guarded by trigger).
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_admin_all on public.profiles
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- courts and open plays: public catalogue, admin-managed.
create policy courts_select_all on public.courts
  for select to anon, authenticated using (true);
create policy courts_admin_all on public.courts
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy open_plays_select_all on public.open_plays
  for select to anon, authenticated using (true);
create policy open_plays_admin_all on public.open_plays
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- court_blocks: admin only. Players see availability through RPCs later.
create policy court_blocks_admin_all on public.court_blocks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- bookings, entries, receipts: players read their own rows; writes go through
-- SECURITY DEFINER RPCs (later phase) or an admin.
create policy bookings_select_own on public.bookings
  for select to authenticated using (user_id = (select auth.uid()));
create policy bookings_admin_all on public.bookings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy open_play_entries_select_own on public.open_play_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy open_play_entries_admin_all on public.open_play_entries
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy receipts_select_own on public.receipts
  for select to authenticated using (user_id = (select auth.uid()));
create policy receipts_admin_all on public.receipts
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
