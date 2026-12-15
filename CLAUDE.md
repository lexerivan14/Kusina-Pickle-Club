# Kusina Pickle Club

Pickleball court rentals and Open Play sessions. Next.js (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth, RLS, Storage), deployed on Vercel Hobby. $0 stack.

## Git rules (always)
- Branches: `feat/<kebab-name>` for features, `fix/<kebab-name>` for bug fixes. Never use `claude/*` or other auto-generated names.
- Author every commit as `lexerivan14 <305455383+lexerivan14@users.noreply.github.com>` (repo-local git config).
- No `Co-Authored-By`, `Signed-off-by` or any AI attribution trailer in commits or PR text.
- Commit at the end of each phase, then stop for the owner's review.

## Commands
- `npm run dev` / `npm run build` / `npm run lint` / `npm run typecheck` / `npm test`
- `npm run db:start` (local Supabase, needs Docker), `npm run db:reset` (migrations + seed), `npm run db:test` (pgTAP)
- Generate types: `npx supabase gen types typescript --local > src/types/database.ts`

## Layout
- `src/app/` routes: `(public)`, `(auth)`, `(player)`, `(admin)/admin`
- `src/actions/` server actions: validate with zod, then call Supabase RPCs
- `src/lib/supabase/` clients: `server.ts`, `browser.ts`, `proxy.ts` (session refresh)
- `src/proxy.ts` is Next 16's renamed middleware
- `supabase/migrations/` SQL, `supabase/seed.sql` local demo data, `supabase/tests/` pgTAP
- `legacy/` old PHP app, reference only; delete in Phase 5

## Frontend stack
- Tailwind CSS 4 + shadcn/ui (components copied into `src/components/ui/`) + lucide-react icons. Install at the start of Phase 3.
- Before building any page or UI component, invoke the `ecc:taste` skill for design direction and follow it.
- Port the "minimal court" look from `legacy/css/style.css` into Tailwind theme variables.

## Next.js 16 notes
- Read `node_modules/next/dist/docs/` before using an API; see `AGENTS.md`.
- `cacheComponents` is on: anything reading cookies or the session renders behind `<Suspense>`.
- Use `supabase.auth.getClaims()` on the server to trust identity, never `getSession()`.

## Data rules
- Reservations are `tstzrange` half-open `[start, end)`. Timezone `Asia/Manila`.
- Overlap is blocked by EXCLUDE constraints plus a per-court row lock in RPCs.
- Writes to bookings, registrations, blocks and receipts go only through `SECURITY DEFINER` RPCs with `set search_path = ''`.
- RLS on every table. Admin check: `public.is_admin()` reading `profiles.role`. A trigger blocks non-admins from changing `role`.
- DB tests: `npm test` runs migration + RLS checks in-process (PGlite); `npm run db:test` (pgTAP) needs Docker.
- Never commit secrets. `.env.local` only; `service_role` key never reaches the browser.

## Build phases
1. Foundation: scaffold, legacy move, CI, keep-alive
2. Database: migrations, RLS, RPCs, storage, seed, pgTAP
3. Player features
4. Admin features
5. Production: Vercel, auth settings, smoke tests, remove `legacy/`
