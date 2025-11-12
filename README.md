# Innofest Portal (Next.js + Supabase)

Full-featured portal for Innofest 2025.
- Email/password auth with verified email
- Profiles (full_name, email, role)
- Team management (leader creates team; leader auto-added to members)
- File uploads (images public; PPT/PDF private via signed URLs)
- Admin dashboard (view all, allocate rooms, generate nomination letters PDF/DOCX, send via email, trigger password reset)
- Secure Row Level Security (RLS) with a SECURITY DEFINER helper `public.is_admin(uuid)`

## Tech Stack
- Next.js App Router
- Supabase (Auth, Postgres, Storage, RLS)
- Styling: CSS utilities (light theme), Sonner toasts
- Documents: @react-pdf/renderer and docx
- Optional: Playwright E2E, GitHub Actions CI

---

## 1) Local Setup (Developers)

**Note**: The Supabase database is **centralized** and managed by the project owner. You only need the environment variables to connect.

1. Clone and install
```bash
git clone <repo_url>
cd innofest-portal
npm install
```

2. Get environment variables from project owner
Ask the project owner for the `.env.local` file or these values:
```
NEXT_PUBLIC_SUPABASE_URL=<provided_by_owner>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<provided_by_owner>
SUPABASE_SERVICE_ROLE_KEY=<provided_by_owner>   # server only
RESEND_API_KEY=<provided_by_owner>              # optional (email letters)
FROM_EMAIL=<provided_by_owner>                  # optional (email letters)
```
Create `.env.local` in the project root and paste the values.

3. Run dev server
```bash
npm run dev
# open http://localhost:3000
```

---

## 2) Supabase Setup (Project Owner Only – Run Once)

**Only the project owner needs to do this.** Collaborators skip this section.

1. SQL schema and policies
- Open Supabase Dashboard → SQL Editor
- Paste the contents of `supabase.sql` (single merged file) and run
- This creates tables (profiles, teams, team_members, room_allocations), policies, helper `public.is_admin`, triggers, and storage buckets

2. Verify
- Tables: profiles, teams, team_members, room_allocations
- Triggers: `on_auth_user_created`, `on_team_created_add_leader`
- Storage buckets: `team-images` (public), `team-ppts` (private)

3. Auth URLs
- Authentication → URL Configuration
  - For dev: Site URL: http://localhost:3000, Redirect: http://localhost:3000/auth/callback
  - For prod: update to your production domain after deployment

4. Make an admin (optional)
```sql
update public.profiles set role='admin' where email='your-admin-email@example.com';
```

5. Share environment variables securely with your team
- Provide `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `SUPABASE_SERVICE_ROLE_KEY` (be careful with service role key; it has full admin access)

---

## 3) Usage (Dev)

- Sign up (Create account)
  - Full name (required), Email, Password
  - A profile row is auto-created via trigger (email + full_name)
- Sign in
  - Email + Password
  - Admins redirect to `/admin`; others to `/dashboard`
- Team dashboard (`/dashboard`)
  - Create team, add members, upload team image (public) and PPT/PDF (private)
- Admin dashboard (`/admin`)
  - View teams/members/assets
  - Allocate room numbers
  - Generate nomination letters (PDF/DOCX)
  - Email nomination letters (requires RESEND_API_KEY + FROM_EMAIL)
  - Trigger password reset for a user

---

## 4) Deploy to Vercel

1. Push code to GitHub
2. In Vercel: Add New Project → import this repo
3. Set Environment Variables (Project Settings → Environment Variables)
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESEND_API_KEY           # optional for emailing letters
FROM_EMAIL               # e.g., Innofest <noreply@yourdomain.com>
```
4. Build settings
- Build command: `next build`
- Output: default (Next.js)

5. Update Supabase Auth URLs for production domain
- Site URL: https://yourapp.com
- Redirect: https://yourapp.com/auth/callback

6. Verify production
- Sign up, sign in, create team, uploads, admin room allocation & letters, sign out

---

## 5) Troubleshooting

- 404 from `rest/v1/teams`: The table likely isn’t created. Run `supabase.sql` and re-check Table Editor.
- SQL error near "IF NOT EXISTS" on triggers: Use the provided DO $$ ... IF NOT EXISTS ... CREATE TRIGGER ... $$ block in `supabase.sql`.
- RLS recursion errors: Policies here avoid recursion by calling `public.is_admin((select auth.uid()))`.
- Email sending fails: Ensure `RESEND_API_KEY` and `FROM_EMAIL` are set and your sending domain is verified in Resend.
- Sign-out 500: Fixed to use absolute origin redirect in `/auth/sign-out`.

---

## 6) Scripts
- `npm run dev` — start dev server
- `npm run build` — production build
- `npm start` — run production build locally (if defined)
- `npm run test:e2e` — Playwright E2E (if configured)

---

## 7) Project Structure (high level)
- `src/app` — App Router pages and route handlers
  - `auth/` — sign-in, sign-up, sign-out, callback
  - `dashboard/` — team dashboard
  - `admin/` — admin dashboard
  - `api/` — server routes (room allocation, nomination letters, storage helpers, admin resets)
- `src/lib/supabase` — server/client helpers
- `supabase.sql` — schema, policies, triggers, storage

If anything is unclear, open an issue or ping the maintainer.
