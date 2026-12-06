# FORGE Athletic Club (gym booking and membership demo)

Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion, Supabase (auth, Postgres, RLS).

Members sign up, pick a plan, browse the class schedule, book and cancel. Admins add and delete classes, see members, and check people in. Seat limits and weekly plan limits are enforced in the database. No payments.

## Run it
    npm install
    npm run dev          # demo mode: no Supabase keys needed, data in localStorage
Demo logins: member@forge.demo / member123, admin@forge.demo / admin123. They live in localStorage only. A build with Supabase keys never loads that code, so those logins cannot reach a real database.

## Use Supabase
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. Sign up in the app, then make yourself admin by auth user id (Dashboard -> Authentication -> Users -> copy the "User UID"). Never promote by email: an email typed at sign-up is unconfirmed, so it is not an identity.
   `update public.profiles set role = 'admin' where id = '<user-uid>';`
The app can only write `full_name` on your profile. Role, email and plan are closed to clients at the column level, so no signed-in user can promote themselves.

## Scroll video hero
`public/media/hero-desktop.mp4` (16:9) and `hero-mobile.mp4` (9:16). Scrolling scrubs the video. Re-encode any clip so every frame is a keyframe, or scrubbing will stutter:
    ffmpeg -i in.mp4 -an -vf scale=1280:-2 -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-desktop.mp4
Keep clips around 5 seconds and under 6 MB each.
