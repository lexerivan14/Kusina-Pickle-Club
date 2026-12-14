# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Apply to a hosted project (Dashboard)

1. Open the project, then **SQL Editor > New query**.
2. Paste all of `migrations/0001_initial_schema.sql` and **Run**. Run it once only; it is not re-runnable.
3. Paste the **section 2** part of `seed.sql` (courts and Open Play) and **Run**. Skip section 1: it creates users with a known demo password and is for local dev only.
4. Create your real admin: **Authentication > Users > Add user** (tick *Auto Confirm User*), or sign up at `/signup`.
5. Promote that user in the SQL Editor (the editor runs without a JWT user, so the role guard allows it):

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
6. **Authentication > URL Configuration**: set Site URL to the deployed URL and add `http://localhost:3000` to Redirect URLs.
7. Put the Project URL and publishable key in `.env.local` (see `.env.example`).

Local: `npm run db:start && npm run db:reset` applies the migration and the full seed. Demo logins: `admin@kusinapickle.test` and `player@kusinapickle.test`, password `DemoPass123!`.
