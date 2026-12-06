# FORGE Athletic Club (gym booking and membership demo)

Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion, Supabase (auth, Postgres, RLS).

Members sign up, pick a plan, open the class calendar, book and cancel. Admins add and delete classes, see members, check people in, and upload the club logo and share image. Seat limits and weekly plan limits are enforced in the database. No payments.

## Run it
    npm install
    npm run dev          # demo mode: no Supabase keys needed, data in localStorage

## Getting into the admin
Demo mode (no Supabase keys, which is what `npm run dev` does out of the box):
1. Open http://localhost:3000/login
2. Press the orange **Enter as admin** button. That is it: you land on /admin.
   The same account works typed by hand: admin@forge.demo / admin123.

Member demo account: member@forge.demo / member123.

The demo accounts are fictional and live in localStorage only. A build with Supabase keys never loads that code, so they cannot reach a real database.

Connected mode (Supabase keys in .env.local):
1. Sign up in the app with your own email.
2. Open Supabase -> Authentication -> Users and copy your **User UID**.
3. Run `update public.profiles set role = 'admin' where id = '<user-uid>';` in the SQL editor.
   Admin is granted by user id, never by email.

## Use Supabase
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. Sign up in the app, then make yourself admin by auth user id (Dashboard -> Authentication -> Users -> copy the "User UID"). Never promote by email: an email typed at sign-up is unconfirmed, so it is not an identity.
   `update public.profiles set role = 'admin' where id = '<user-uid>';`
The app can only write `full_name` on your profile. Role, email and plan are closed to clients at the column level, so no signed-in user can promote themselves.

## The schedule
One month calendar. A day with classes shows a dot per class; tap the day and a panel opens with that day's times, seats left, and Book / Cancel.

## Brand artwork
Admin -> Brand uploads the logo (used as the tab icon) and a 1200x630 share image. Both are shrunk in the browser before upload. Placeholders live in `public/brand/` and are used until you upload your own; "Use placeholder" puts them back. Demo mode keeps the images in localStorage; connected mode stores them in the `brand` storage bucket and the `branding` table.

## Scroll video hero
`public/media/hero-desktop.mp4` (16:9) and `hero-mobile.mp4` (9:16). Scrolling scrubs the video. Re-encode any clip so every frame is a keyframe, or scrubbing will stutter:
    ffmpeg -i in.mp4 -an -vf scale=1280:-2 -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-desktop.mp4
Keep clips around 5 seconds and under 6 MB each.
