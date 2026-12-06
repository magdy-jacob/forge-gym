import { createBrowserClient } from "@supabase/ssr";
import type {
  Attendee,
  Booking,
  Branding,
  GymClass,
  MemberRow,
  Profile,
} from "./types";

let client: ReturnType<typeof createBrowserClient> | null = null;
const sb = () => (client ??= createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!));
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export const remote = {
  async getProfile(): Promise<Profile | null> {
    const { data: { user } } = await sb().auth.getUser();
    if (!user) return null;
    const { data, error } = await sb().from("profiles").select("id, full_name, email, role, plan_id").eq("id", user.id).single();
    fail(error); return data as Profile;
  },
  async signUp(email: string, password: string, name: string) {
    const { error } = await sb().auth.signUp({ email, password, options: { data: { full_name: name } } }); fail(error);
  },
  async signIn(email: string, password: string) {
    const { error } = await sb().auth.signInWithPassword({ email, password }); fail(error);
  },
  async signOut() { await sb().auth.signOut(); },
  async listClasses(): Promise<GymClass[]> {
    const { data, error } = await sb().from("class_availability").select("*").order("starts_at"); fail(error);
    return data as GymClass[];
  },
  async myBookings(): Promise<Booking[]> {
    const { data, error } = await sb().from("bookings").select("*").eq("status", "booked"); fail(error);
    return data as Booking[];
  },
  async book(classId: string) { const { error } = await sb().rpc("book_class", { p_class: classId }); fail(error); },
  async cancel(bookingId: string) { const { error } = await sb().rpc("cancel_booking", { p_booking: bookingId }); fail(error); },
  async setPlan(planId: string) { const { error } = await sb().rpc("set_my_plan", { p_plan: planId }); fail(error); },
  async createClass(c: Omit<GymClass, "id" | "booked_count">) { const { error } = await sb().from("classes").insert(c); fail(error); },
  async deleteClass(id: string) { const { error } = await sb().from("classes").delete().eq("id", id); fail(error); },
  async listMembers(): Promise<MemberRow[]> {
    const { data, error } = await sb().from("member_overview").select("*"); fail(error); return data as MemberRow[];
  },
  async attendees(classId: string): Promise<Attendee[]> {
    const { data, error } = await sb().from("bookings").select("id, user_id, checked_in, profiles(full_name, email)")
      .eq("class_id", classId).eq("status", "booked"); fail(error);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data as any[]).map((r) => ({ booking_id: r.id, user_id: r.user_id, checked_in: r.checked_in, full_name: r.profiles.full_name, email: r.profiles.email }));
  },
  async toggleCheckin(bookingId: string) { const { error } = await sb().rpc("toggle_checkin", { p_booking: bookingId }); fail(error); },
  async getBranding(): Promise<Branding> {
    const { data, error } = await sb()
      .from("branding")
      .select("logo_url, og_url")
      .eq("id", 1)
      .maybeSingle();
    fail(error);
    return (data as Branding | null) ?? { logo_url: null, og_url: null };
  },
  async setBranding(patch: Partial<Branding>) {
    const { error } = await sb()
      .from("branding")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", 1);
    fail(error);
  },
  async uploadBrand(kind: "logo" | "og", blob: Blob): Promise<string> {
    const path = kind === "logo" ? "logo.png" : "og.png";
    const { error } = await sb()
      .storage.from("brand")
      .upload(path, blob, { upsert: true, contentType: "image/png", cacheControl: "60" });
    fail(error);
    const { data } = sb().storage.from("brand").getPublicUrl(path);
    return `${data.publicUrl}?v=${Date.now()}`;
  },
};
