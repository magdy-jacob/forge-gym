// Demo backend: same behaviour as the Supabase one, stored in localStorage.
import type {
  Attendee,
  Booking,
  Branding,
  GymClass,
  MemberRow,
  Profile,
} from "./types";
import { PLANS } from "./types";

type Db = {
  users: (Profile & { password: string })[];
  classes: Omit<GymClass, "booked_count">[];
  bookings: Booking[];
  session: string | null;
  branding?: Branding;
};
const KEY = "forge-demo-db-v1";
const uid = () => Math.random().toString(36).slice(2, 10);

function seed(): Db {
  const titles = [
    ["Strength Foundations", "Omar", "Studio A", 20],
    ["HIIT 45", "Salma", "Studio B", 16],
    ["Boxing Conditioning", "Karim", "Ring", 12],
    ["Mobility Flow", "Nour", "Studio A", 18],
    ["Olympic Lifting", "Omar", "Platform", 8],
    ["Spin Ride", "Mariam", "Cycle Room", 14],
  ] as const;
  const classes: Db["classes"] = [];
  const base = new Date();
  base.setMinutes(0, 0, 0);
  for (let d = 0; d < 7; d++) {
    for (const h of [7, 12, 18, 20]) {
      const t = titles[(d * 4 + h) % titles.length];
      const s = new Date(base);
      s.setDate(s.getDate() + d);
      s.setHours(h);
      if (s.getTime() < Date.now()) continue;
      classes.push({
        id: uid(),
        title: t[0],
        coach: t[1],
        room: t[2],
        starts_at: s.toISOString(),
        duration_min: 45,
        capacity: t[3],
      });
    }
  }
  const users: Db["users"] = [
    {
      id: "u-admin",
      full_name: "Admin Demo",
      email: "admin@forge.demo",
      role: "admin",
      plan_id: null,
      password: "admin123",
    },
    {
      id: "u-member",
      full_name: "Member Demo",
      email: "member@forge.demo",
      role: "member",
      plan_id: "plus",
      password: "member123",
    },
    {
      id: "u-sara",
      full_name: "Sara Adel",
      email: "sara@forge.demo",
      role: "member",
      plan_id: "basic",
      password: "x",
    },
    {
      id: "u-ali",
      full_name: "Ali Hassan",
      email: "ali@forge.demo",
      role: "member",
      plan_id: "unlimited",
      password: "x",
    },
  ];
  const bookings: Booking[] = [];
  classes.slice(0, 6).forEach((c, i) => {
    for (const u of ["u-sara", "u-ali"].slice(0, 1 + (i % 2)))
      bookings.push({
        id: uid(),
        class_id: c.id,
        user_id: u,
        status: "booked",
        checked_in: false,
        created_at: new Date().toISOString(),
      });
  });
  return { users, classes, bookings, session: null };
}
function load(): Db {
  const raw = localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  const d = seed();
  localStorage.setItem(KEY, JSON.stringify(d));
  return d;
}
const save = (d: Db) => localStorage.setItem(KEY, JSON.stringify(d));
const strip = (u: Db["users"][number]): Profile => ({
  id: u.id,
  full_name: u.full_name,
  email: u.email,
  role: u.role,
  plan_id: u.plan_id,
});
const count = (d: Db, id: string) =>
  d.bookings.filter((b) => b.class_id === id && b.status === "booked").length;

export const demo = {
  async getProfile(): Promise<Profile | null> {
    const d = load();
    const u = d.users.find((x) => x.id === d.session);
    return u ? strip(u) : null;
  },
  async signUp(email: string, password: string, name: string) {
    const d = load();
    if (d.users.some((u) => u.email === email))
      throw new Error("This email is already registered.");
    const u = {
      id: uid(),
      full_name: name,
      email,
      role: "member" as const,
      plan_id: null,
      password,
    };
    d.users.push(u);
    d.session = u.id;
    save(d);
  },
  async signIn(email: string, password: string) {
    const d = load();
    const u = d.users.find((x) => x.email === email && x.password === password);
    if (!u) throw new Error("Wrong email or password.");
    d.session = u.id;
    save(d);
  },
  async signOut() {
    const d = load();
    d.session = null;
    save(d);
  },
  async listClasses(): Promise<GymClass[]> {
    const d = load();
    return d.classes
      .map((c) => ({ ...c, booked_count: count(d, c.id) }))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  },
  async myBookings(): Promise<Booking[]> {
    const d = load();
    return d.bookings.filter(
      (b) => b.user_id === d.session && b.status === "booked",
    );
  },
  async book(classId: string) {
    const d = load();
    const me = d.users.find((u) => u.id === d.session);
    if (!me) throw new Error("Sign in first.");
    if (!me.plan_id) throw new Error("Pick a membership plan before booking.");
    const c = d.classes.find((x) => x.id === classId);
    if (!c) throw new Error("Class not found.");
    if (new Date(c.starts_at).getTime() < Date.now())
      throw new Error("This class already started.");
    if (
      d.bookings.some(
        (b) =>
          b.class_id === classId &&
          b.user_id === me.id &&
          b.status === "booked",
      )
    )
      throw new Error("You already booked this class.");
    if (count(d, classId) >= c.capacity) throw new Error("This class is full.");
    d.bookings.push({
      id: uid(),
      class_id: classId,
      user_id: me.id,
      status: "booked",
      checked_in: false,
      created_at: new Date().toISOString(),
    });
    save(d);
  },
  async cancel(bookingId: string) {
    const d = load();
    const b = d.bookings.find(
      (x) => x.id === bookingId && x.user_id === d.session,
    );
    if (!b) throw new Error("Booking not found.");
    b.status = "cancelled";
    save(d);
  },
  async setPlan(planId: string) {
    const d = load();
    const u = d.users.find((x) => x.id === d.session);
    if (!u || !PLANS.some((p) => p.id === planId))
      throw new Error("Invalid plan.");
    u.plan_id = planId;
    save(d);
  },
  async createClass(c: Omit<GymClass, "id" | "booked_count">) {
    const d = load();
    d.classes.push({ ...c, id: uid() });
    save(d);
  },
  async deleteClass(id: string) {
    const d = load();
    d.classes = d.classes.filter((c) => c.id !== id);
    d.bookings = d.bookings.filter((b) => b.class_id !== id);
    save(d);
  },
  async listMembers(): Promise<MemberRow[]> {
    const d = load();
    return d.users
      .filter((u) => u.role === "member")
      .map((u) => ({
        ...strip(u),
        active_bookings: d.bookings.filter(
          (b) => b.user_id === u.id && b.status === "booked",
        ).length,
      }));
  },
  async attendees(classId: string): Promise<Attendee[]> {
    const d = load();
    return d.bookings
      .filter((b) => b.class_id === classId && b.status === "booked")
      .map((b) => {
        const u = d.users.find((x) => x.id === b.user_id)!;
        return {
          booking_id: b.id,
          user_id: u.id,
          full_name: u.full_name,
          email: u.email,
          checked_in: b.checked_in,
        };
      });
  },
  async toggleCheckin(bookingId: string) {
    const d = load();
    const b = d.bookings.find((x) => x.id === bookingId);
    if (b) {
      b.checked_in = !b.checked_in;
      save(d);
    }
  },
  async getBranding(): Promise<Branding> {
    const d = load();
    return d.branding ?? { logo_url: null, og_url: null };
  },
  async setBranding(patch: Partial<Branding>) {
    const d = load();
    d.branding = { ...(d.branding ?? { logo_url: null, og_url: null }), ...patch };
    save(d);
  },
  async uploadBrand(kind: "logo" | "og", blob: Blob): Promise<string> {
    // Demo mode keeps the image inline in localStorage; there is no storage bucket to upload to.
    return await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(new Error("Could not read that image."));
      r.readAsDataURL(blob);
    });
  },
};
