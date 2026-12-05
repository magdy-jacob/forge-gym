# FORGE Athletic Club (gym booking and membership demo)

Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion, Supabase (auth, Postgres, RLS).

Members sign up, pick a plan, browse the class schedule, book and cancel. Admins add and delete classes, see members, and check people in. Seat limits and weekly plan limits are enforced in the database. No payments.

## Run it
    npm install
    npm run dev          # demo mode: no Supabase keys needed, data in localStorage
Demo logins: member@forge.demo / member123, admin@forge.demo / admin123.

## Use Supabase
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. Sign up in the app, then make yourself admin:
   `update public.profiles set role = 'admin' where email = 'you@example.com';`

## Scroll video hero
`public/media/hero-desktop.mp4` (16:9) and `hero-mobile.mp4` (9:16). Scrolling scrubs the video. Re-encode any clip so every frame is a keyframe, or scrubbing will stutter:
    ffmpeg -i in.mp4 -an -vf scale=1280:-2 -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-desktop.mp4
Keep clips around 5 seconds and under 6 MB each.
