-- FORGE gym booking: schema, RLS and booking functions. Run once in the Supabase SQL editor.

create table public.plans (
  id text primary key,
  name text not null,
  price_egp int not null,
  classes_per_week int not null
);
insert into public.plans values ('basic','Basic',600,2),('plus','Plus',950,5),('unlimited','Unlimited',1400,99);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'member' check (role in ('member','admin')),
  plan_id text references public.plans(id),
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  coach text not null,
  room text not null,
  starts_at timestamptz not null,
  duration_min int not null default 45 check (duration_min > 0),
  capacity int not null check (capacity > 0)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'booked' check (status in ('booked','cancelled')),
  checked_in boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index one_active_booking on public.bookings (class_id, user_id) where status = 'booked';

-- Helpers
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row level security
alter table public.plans enable row level security;
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.bookings enable row level security;

create policy plans_read on public.plans for select using (true);
create policy classes_read on public.classes for select using (true);
create policy classes_admin_write on public.classes for all using (public.is_admin()) with check (public.is_admin());

create policy profiles_read_own_or_admin on public.profiles for select using (id = auth.uid() or public.is_admin());
-- Members may change their own name only. Role and plan change through functions / admin.
create policy profiles_update_own on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

create policy bookings_read_own_or_admin on public.bookings for select using (user_id = auth.uid() or public.is_admin());
-- No direct insert/update/delete on bookings: all writes go through the functions below.

-- Public class list with seat counts (counts only, no personal data)
create view public.class_availability as
  select c.*, (select count(*) from public.bookings b where b.class_id = c.id and b.status = 'booked')::int as booked_count
  from public.classes c;
grant select on public.class_availability to anon, authenticated;

-- Admin member overview: runs with the caller's rights, so RLS limits it to admins
create view public.member_overview with (security_invoker = true) as
  select p.id, p.full_name, p.email, p.role, p.plan_id,
    (select count(*) from public.bookings b where b.user_id = p.id and b.status = 'booked')::int as active_bookings
  from public.profiles p where p.role = 'member';

-- Booking functions
create or replace function public.set_my_plan(p_plan text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if not exists (select 1 from public.plans where id = p_plan) then raise exception 'Invalid plan.'; end if;
  update public.profiles set plan_id = p_plan where id = auth.uid();
end $$;

create or replace function public.book_class(p_class uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c public.classes; me public.profiles; lim int; used int;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select * into me from public.profiles where id = auth.uid();
  if me.plan_id is null then raise exception 'Pick a membership plan before booking.'; end if;
  select * into c from public.classes where id = p_class for update;  -- serialises bookings per class
  if not found then raise exception 'Class not found.'; end if;
  if c.starts_at < now() then raise exception 'This class already started.'; end if;
  if exists (select 1 from public.bookings where class_id = p_class and user_id = me.id and status = 'booked') then
    raise exception 'You already booked this class.'; end if;
  if (select count(*) from public.bookings where class_id = p_class and status = 'booked') >= c.capacity then
    raise exception 'This class is full.'; end if;
  select classes_per_week into lim from public.plans where id = me.plan_id;
  select count(*) into used from public.bookings b join public.classes k on k.id = b.class_id
    where b.user_id = me.id and b.status = 'booked' and date_trunc('week', k.starts_at) = date_trunc('week', c.starts_at);
  if used >= lim then raise exception 'Your plan allows % classes a week.', lim; end if;
  insert into public.bookings (class_id, user_id) values (p_class, me.id);
end $$;

create or replace function public.cancel_booking(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'cancelled' where id = p_booking and user_id = auth.uid() and status = 'booked';
  if not found then raise exception 'Booking not found.'; end if;
end $$;

create or replace function public.toggle_checkin(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.bookings set checked_in = not checked_in where id = p_booking;
end $$;

revoke all on function public.book_class, public.cancel_booking, public.set_my_plan, public.toggle_checkin from public, anon;
grant execute on function public.book_class, public.cancel_booking, public.set_my_plan, public.toggle_checkin to authenticated;

-- Brand artwork: the logo (tab icon) and the share image, uploaded from the admin page.
create table if not exists public.branding (
  id int primary key default 1 check (id = 1),
  logo_url text,
  og_url text,
  updated_at timestamptz not null default now()
);
insert into public.branding (id) values (1) on conflict (id) do nothing;
alter table public.branding enable row level security;
create policy branding_read on public.branding for select using (true);
create policy branding_admin_write on public.branding for update using (public.is_admin()) with check (public.is_admin());
grant select on public.branding to anon, authenticated;
grant update (logo_url, og_url, updated_at) on public.branding to authenticated;
revoke insert, update, delete on public.branding from anon, authenticated;

-- Public bucket for those two images. Anyone can read them (they are on the public site),
-- only admins can replace them.
insert into storage.buckets (id, name, public) values ('brand', 'brand', true) on conflict (id) do nothing;
create policy brand_public_read on storage.objects for select using (bucket_id = 'brand');
create policy brand_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'brand' and public.is_admin());
create policy brand_admin_update on storage.objects for update to authenticated using (bucket_id = 'brand' and public.is_admin()) with check (bucket_id = 'brand' and public.is_admin());
create policy brand_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'brand' and public.is_admin());

-- Privilege boundary: no client can write role, email or plan_id. Only full_name is
-- writable from the app; everything else moves through the functions above or the SQL editor.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Admin is granted by auth user id, never by an email string: an email typed at sign-up is an
-- unconfirmed claim, and anyone can register a lookalike address. The id is the identity.
--   Dashboard -> Authentication -> Users -> copy the user's "User UID"
--   update public.profiles set role = 'admin' where id = '<user-uid>';
-- Take it back the same way:  ... set role = 'member' where id = '<user-uid>';
