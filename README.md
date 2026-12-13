# Kusina Pickle Club

Book pickleball courts and join Open Play sessions.

Stack: Next.js 16 (App Router, TypeScript, Tailwind CSS), Supabase (Postgres, Auth, Row-Level Security, Storage), Vercel.

## Local setup

1. Install Node 22+ and Docker.
2. `npm install`
3. `npm run db:start`, then copy the API URL and publishable key it prints into `.env.local` (see `.env.example`).
4. `npm run dev` and open http://localhost:3000

## GitHub secrets

The keep-alive workflow needs `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for the hosted project.

The previous PHP version lives in `legacy/` during the migration.
