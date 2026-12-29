# Thaqafa (ثقافة) bookstore

## Run locally
    npm ci
    npm run dev      # http://localhost:3000

## Checks
    npm run lint
    npm run build

## Structure
    src/app/             pages and routes (public site and /admin share this app)
    src/components/      reusable UI
    src/lib/             shared helpers
    supabase/migrations/ database SQL

## Supabase setup
1. Copy `.env.example` to `.env.local` and fill in the URL and publishable key.
2. In the SQL Editor, run the files in `supabase/migrations` in order. Never run `supabase/tests/local_stub.sql`.
3. Authentication: turn off new sign-ups, then add your user with an email and password.
4. Run, with your email: `insert into public.owners select id from auth.users where email = 'you@example.com';`
5. Sign in at `/admin/login`.

## Not built yet
Card payments (needs a provider) and CAPTCHA.
