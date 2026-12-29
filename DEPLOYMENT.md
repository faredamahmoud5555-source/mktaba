# Deploying (Vercel)
1. Run every file in `supabase/migrations`, in order, once each. If 001–005 already ran, run only 006.
2. Push the project to a private GitHub repository. Never commit `.env.local`.
3. In Vercel, import the repository.
4. Add environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (server only).
5. Deploy, then keep Supabase sign-ups turned off.

Note: Vercel limits request bodies to about 4.5 MB, so keep images under 4 MB.

## Before launch
- Place a test order; approve, reject and cancel; check stock each time.
- Sign out and confirm `/admin` pages redirect to the login.
- Fill in policies, delivery fees and the wallet number.
- Add a CAPTCHA to checkout; the built-in order limit is only basic.
