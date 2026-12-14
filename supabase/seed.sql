-- Kusina Pickle Club demo data. Safe to run more than once.
--
-- WARNING: section 1 creates users with a KNOWN PASSWORD. Use it for local
-- development only. On a hosted project, skip section 1 (create real users
-- from Authentication > Users, then promote one: see supabase/README.md).

-- 1. Demo users (local dev only) ------------------------------------------
-- Admin  : admin@kusinapickle.test  / DemoPass123!
-- Player : player@kusinapickle.test / DemoPass123!
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111',
   'authenticated', 'authenticated', 'admin@kusinapickle.test',
   extensions.crypt('DemoPass123!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Demo Admin"}',
   now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222',
   'authenticated', 'authenticated', 'player@kusinapickle.test',
   extensions.crypt('DemoPass123!', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Demo Player"}',
   now(), now(), '', '', '', '')
on conflict do nothing;

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   '{"sub":"11111111-1111-4111-8111-111111111111","email":"admin@kusinapickle.test"}',
   'email', now(), now(), now()),
  ('22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222',
   '{"sub":"22222222-2222-4222-8222-222222222222","email":"player@kusinapickle.test"}',
   'email', now(), now(), now())
on conflict do nothing;

-- The signup trigger created both profiles as 'player'; promote the admin.
update public.profiles set role = 'admin' where id = '11111111-1111-4111-8111-111111111111';

-- 2. Courts and Open Play (safe for any environment) ------------------------
insert into public.courts (id, name, surface_type, hourly_rate, status, open_time, close_time) values
  ('c0000000-0000-4000-8000-000000000001', 'Court 1', 'Hard court', 400, 'active', '06:00', '22:00'),
  ('c0000000-0000-4000-8000-000000000002', 'Court 2', 'Hard court', 400, 'active', '06:00', '22:00'),
  ('c0000000-0000-4000-8000-000000000003', 'Court 3', 'Cushioned acrylic', 500, 'active', '06:00', '22:00'),
  ('c0000000-0000-4000-8000-000000000004', 'Court 4', 'Cushioned acrylic', 500, 'maintenance', '06:00', '22:00')
on conflict do nothing;

-- Dates are relative to the day the seed first runs, in Manila time.
insert into public.open_plays (id, court_id, title, start_time, end_time, max_players, fee, status) values
  ('f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'Evening Open Play',
   (date_trunc('day', now() at time zone 'Asia/Manila') + interval '1 day 18 hours') at time zone 'Asia/Manila',
   (date_trunc('day', now() at time zone 'Asia/Manila') + interval '1 day 20 hours') at time zone 'Asia/Manila',
   12, 150, 'open'),
  ('f0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002',
   'Weekend Morning Open Play',
   (date_trunc('day', now() at time zone 'Asia/Manila') + interval '3 days 8 hours') at time zone 'Asia/Manila',
   (date_trunc('day', now() at time zone 'Asia/Manila') + interval '3 days 10 hours') at time zone 'Asia/Manila',
   16, 200, 'open')
on conflict do nothing;
