// RLS and booking tests for a connected Supabase project (public key only).
// Needs "Confirm email" switched off while it runs.
//   SUPABASE_URL=... SUPABASE_ANON=... node tests/rls-test.mjs setup   -> creates 5 test users (a, b, c, adm, np) and prints each user id
//   run in the SQL editor with the adm user id printed above (never an email string):
//     update public.profiles set role='admin' where id='<adm user id>';
//   SUPABASE_URL=... SUPABASE_ANON=... node tests/rls-test.mjs run     -> runs the checks
//   run in the SQL editor:  delete from auth.users where email like '%@forge-test.invalid';
import { createClient } from "@supabase/supabase-js";
const { SUPABASE_URL: url, SUPABASE_ANON: anon } = process.env;
const mk = () => createClient(url, anon, { auth: { persistSession: false } });
const cred = (t) => ({
  email: `${t}-test@forge-test.invalid`.replace(/^adm-test/, "adm-test"),
  password: `Forge!test-${t}-2026`,
});
const tags = ["a", "b", "c", "adm", "np"];
const mode = process.argv[2];

if (mode === "setup") {
  for (const t of tags) {
    const { error, data } = await mk().auth.signUp({
      ...cred(t),
      options: { data: { full_name: `Test ${t}` } },
    });
    console.log(t, error ? error.message : `created ${data.user?.id ?? ""}`);
  }
  process.exit(0);
}

let fails = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`);
  if (!ok) fails++;
};
const login = async (t) => {
  const c = mk();
  const r = await c.auth.signInWithPassword(cred(t));
  if (r.error) throw new Error(t + ": " + r.error.message);
  return { c, id: r.data.user.id };
};

const [a, b, c3, ad, np] = await Promise.all(tags.map(login));
for (const u of [a, b, c3]) {
  const r = await u.c.rpc("set_my_plan", { p_plan: "unlimited" });
  if (r.error) throw r.error;
}
check(
  "admin account is admin",
  (await ad.c.from("profiles").select("role").eq("id", ad.id).single()).data
    .role === "admin",
);

const mkClass = async (title, hoursAhead, capacity) => {
  const r = await ad.c
    .from("classes")
    .insert({
      title,
      coach: "T",
      room: "T",
      starts_at: new Date(Date.now() + 36e5 * hoursAhead).toISOString(),
      capacity,
    })
    .select()
    .single();
  if (r.error) throw r.error;
  return r.data;
};
const cls = await mkClass("TEST last seat", 30, 1);

// 1. capacity race
const res = await Promise.all(
  [a, b, c3].map((u) => u.c.rpc("book_class", { p_class: cls.id })),
);
const ok = res.filter((r) => !r.error).length;
const rows = (
  await ad.c
    .from("bookings")
    .select("id")
    .eq("class_id", cls.id)
    .eq("status", "booked")
).data;
check(
  "last seat: exactly one booking succeeds",
  ok === 1 && rows.length === 1,
  `(succeeded ${ok}, rows ${rows.length})`,
);
check(
  "last seat: losers get a clear 'full' error",
  res.filter((r) => r.error).every((r) => /full/i.test(r.error.message)),
);
check(
  "seat counter shows 1 of 1",
  (
    await mk()
      .from("class_availability")
      .select("booked_count")
      .eq("id", cls.id)
      .single()
  ).data.booked_count === 1,
);

// 2. isolation
const users = [a, b, c3];
const winner = users[res.findIndex((r) => !r.error)];
const other = users.find((u) => u !== winner);
const bookingId = rows[0].id;
const seeW = await winner.c.from("bookings").select("*"),
  seeO = await other.c.from("bookings").select("*");
check(
  "member sees only own bookings",
  seeW.data.length === 1 &&
    seeW.data[0].user_id === winner.id &&
    seeO.data.length === 0,
);
check(
  "member cannot cancel someone else's booking",
  !!(await other.c.rpc("cancel_booking", { p_booking: bookingId })).error,
);
check(
  "member cannot update bookings directly",
  (
    (
      await other.c
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId)
        .select()
    ).data ?? []
  ).length === 0,
);
check(
  "member cannot insert bookings directly",
  !!(
    await other.c
      .from("bookings")
      .insert({ class_id: cls.id, user_id: other.id })
  ).error,
);
check(
  "member cannot delete bookings directly",
  (
    (await other.c.from("bookings").delete().eq("id", bookingId).select())
      .data ?? []
  ).length === 0,
);
check(
  "booking still intact after those attempts",
  (await ad.c.from("bookings").select("status").eq("id", bookingId).single())
    .data.status === "booked",
);

// 3. no admin reach for members
const profs = await other.c.from("profiles").select("id");
check(
  "member sees only own profile",
  profs.data.length === 1 && profs.data[0].id === other.id,
);
const mo = (await other.c.from("member_overview").select("*")).data ?? [];
check(
  "member_overview shows a member only their own row",
  mo.length === 1 && mo[0].id === other.id,
);
check(
  "member cannot create a class",
  !!(
    await other.c
      .from("classes")
      .insert({
        title: "x",
        coach: "x",
        room: "x",
        starts_at: new Date().toISOString(),
        capacity: 5,
      })
  ).error,
);
check(
  "member cannot delete a class",
  (
    (await other.c.from("classes").delete().eq("id", cls.id).select()).data ??
    []
  ).length === 0,
);
check(
  "member cannot toggle check-in",
  !!(await other.c.rpc("toggle_checkin", { p_booking: bookingId })).error,
);
await other.c.from("profiles").update({ role: "admin" }).eq("id", other.id);
check(
  "member cannot make themselves admin",
  (await other.c.from("profiles").select("role").eq("id", other.id).single())
    .data.role === "member",
);
// role, email and plan are closed to clients at the column level, so these cannot even be attempted
const beforeCols = (
  await other.c
    .from("profiles")
    .select("email, plan_id")
    .eq("id", other.id)
    .single()
).data;
await other.c
  .from("profiles")
  .update({ email: "admin@forge.demo" })
  .eq("id", other.id);
await other.c
  .from("profiles")
  .update({ plan_id: "unlimited" })
  .eq("id", other.id);
const afterCols = (
  await other.c
    .from("profiles")
    .select("email, plan_id")
    .eq("id", other.id)
    .single()
).data;
check(
  "member cannot change their own email or plan directly",
  afterCols.email === beforeCols.email &&
    afterCols.plan_id === beforeCols.plan_id,
  `(${beforeCols.email}/${beforeCols.plan_id} -> ${afterCols.email}/${afterCols.plan_id})`,
);
const nameBefore = (
  await other.c.from("profiles").select("full_name").eq("id", other.id).single()
).data.full_name;
await other.c
  .from("profiles")
  .update({ full_name: nameBefore + " X" })
  .eq("id", other.id);
const nameAfter = (
  await other.c.from("profiles").select("full_name").eq("id", other.id).single()
).data.full_name;
check(
  "member can still change their own name",
  nameAfter === nameBefore + " X",
  `(${nameBefore} -> ${nameAfter})`,
);
const anonC = mk();
check(
  "anonymous cannot read bookings or profiles",
  ((await anonC.from("bookings").select("*")).data ?? []).length === 0 &&
    ((await anonC.from("profiles").select("*")).data ?? []).length === 0,
);
check(
  "anonymous cannot book",
  !!(await anonC.rpc("book_class", { p_class: cls.id })).error,
);

// 4. admin
check(
  "admin sees all bookings",
  ((await ad.c.from("bookings").select("*").eq("class_id", cls.id)).data ?? [])
    .length === 1,
);
check(
  "admin sees members",
  ((await ad.c.from("member_overview").select("*")).data ?? []).length >= 4,
);
check(
  "admin can check in",
  !(await ad.c.rpc("toggle_checkin", { p_booking: bookingId })).error,
);

// 5. rules
check(
  "no plan, no booking",
  !!(await np.c.rpc("book_class", { p_class: cls.id })).error,
);
check(
  "double booking is refused",
  !!(await winner.c.rpc("book_class", { p_class: cls.id })).error,
);
const past = await mkClass("TEST past", -1, 5);
check(
  "cannot book a class that started",
  !!(await winner.c.rpc("book_class", { p_class: past.id })).error,
);
const c2 = await mkClass("TEST cancel and rebook", 31, 1);
const first = await a.c.rpc("book_class", { p_class: c2.id });
const second = await b.c.rpc("book_class", { p_class: c2.id });
const aBooking = (
  await a.c
    .from("bookings")
    .select("id")
    .eq("class_id", c2.id)
    .eq("status", "booked")
    .single()
).data.id;
await a.c.rpc("cancel_booking", { p_booking: aBooking });
const third = await b.c.rpc("book_class", { p_class: c2.id });
check(
  "cancelling frees the seat",
  !first.error && !!second.error && !third.error,
);

await ad.c.from("classes").delete().like("title", "TEST %");
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
