# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Apply to a hosted project (Dashboard)

1. Open the project, then **SQL Editor > New query**.
2. Paste all of `migrations/0001_initial_schema.sql` and **Run**. Run it once only; it is not re-runnable.
3. Paste `migrations/0002_player_features.sql` and **Run**, then `migrations/0003_storage.sql` and **Run** (creates the `avatars` and `court-photos` Storage buckets and their policies), then `migrations/0004_admin_features.sql` and **Run** (admin notes, Open Play cover image, admin RPCs and court photo triggers). Each runs once only.
4. Paste the **section 2** part of `seed.sql` (courts and Open Play) and **Run**. Skip section 1: it creates users with a known demo password and is for local dev only.
5. Create your real admin: **Authentication > Users > Add user** (tick *Auto Confirm User*), or sign up at `/signup`.
6. Promote that user in the SQL Editor (the editor runs without a JWT user, so the role guard allows it):

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
7. **Authentication > URL Configuration**: set Site URL to the deployed URL and add `http://localhost:3000` to Redirect URLs.
8. Put the Project URL and publishable key in `.env.local` (see `.env.example`).

Local: `npm run db:start && npm run db:reset` applies all migrations and the full seed. Demo logins: `admin@kusinapickle.test` and `player@kusinapickle.test`, password `DemoPass123!`.

E2E (Playwright, needs the local stack above and `.env.local`): `npm run test:e2e`.
