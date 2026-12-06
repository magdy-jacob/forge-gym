"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, isDemo } from "@/lib/data";
import { useAuth } from "@/components/auth";
import { PLANS, type Attendee, type Branding, type GymClass, type MemberRow } from "@/lib/types";
import { dayLabel, timeLabel } from "@/lib/fmt";

// Shrink an upload before it leaves the browser, so the logo stays a favicon-sized file.
async function toBlob(file: File, width: number, height: number, mode: "fit" | "cover"): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("That file is not an image."));
      i.src = url;
    });
    const scale =
      mode === "fit"
        ? Math.min(1, width / img.width, height / img.height)
        : Math.max(width / img.width, height / img.height);
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available in this browser.");
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, Math.round((width - w) / 2), Math.round((height - h) / 2), w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!blob) throw new Error("Could not convert that image.");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Admin() {
  const { profile, loading, refresh } = useAuth();
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [open, setOpen] = useState<string>("");
  const [att, setAtt] = useState<Attendee[]>([]);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ title: "", coach: "", room: "Studio A", when: "", duration_min: 45, capacity: 15 });
  const [brand, setBrand] = useState<Branding>({ logo_url: null, og_url: null });
  const [brandMsg, setBrandMsg] = useState("");
  const [brandBusy, setBrandBusy] = useState("");

  const load = useCallback(async () => {
    const [c, m, b] = await Promise.all([api.listClasses(), api.listMembers(), api.getBranding()]);
    setClasses(c.filter((x) => new Date(x.starts_at).getTime() > Date.now() - 36e5));
    setMembers(m);
    setBrand(b);
  }, []);
  useEffect(() => {
    if (profile?.role === "admin") void load();
  }, [profile, load]);
  const toggle = async (id: string) => {
    if (open === id) return setOpen("");
    setOpen(id);
    setAtt(await api.attendees(id));
  };

  if (loading) return null;
  if (profile?.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-6 py-20">
        <h1 className="display text-5xl">Admins only</h1>
        <p className="mt-3 text-sm text-muted">This page needs an admin account.</p>
        {isDemo && (
          <div className="mt-6 rounded-2xl border border-brand/50 bg-brand/10 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-brand">Demo mode</p>
            <p className="mt-2 text-sm text-white/80">
              Sign in with the demo admin to see this page: admin@forge.demo / admin123.
            </p>
            <button
              className="btn btn-primary mt-4 w-full"
              onClick={async () => {
                await api.signIn("admin@forge.demo", "admin123");
                await refresh();
              }}
            >
              Enter as admin
            </button>
          </div>
        )}
        <Link href="/login" className="mt-6 inline-block text-sm text-brand underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  const upcoming = classes.filter((c) => new Date(c.starts_at).getTime() > Date.now());
  const seats = upcoming.reduce((s, c) => s + c.capacity, 0);
  const booked = upcoming.reduce((s, c) => s + c.booked_count, 0);
  const stats = [
    ["Members", members.length],
    ["Upcoming classes", upcoming.length],
    ["Booked seats", booked],
    ["Fill rate", seats ? `${Math.round((booked / seats) * 100)}%` : "0%"],
  ];

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      await api.createClass({
        title: f.title,
        coach: f.coach,
        room: f.room,
        starts_at: new Date(f.when).toISOString(),
        duration_min: Number(f.duration_min),
        capacity: Number(f.capacity),
      });
      setF({ ...f, title: "", coach: "" });
      await load();
    } catch (x) {
      setErr((x as Error).message);
    }
  }

  async function upload(kind: "logo" | "og", file: File | undefined) {
    if (!file) return;
    setBrandBusy(kind);
    setBrandMsg("");
    try {
      const blob = kind === "logo" ? await toBlob(file, 512, 512, "fit") : await toBlob(file, 1200, 630, "cover");
      const url = await api.uploadBrand(kind, blob);
      const patch = kind === "logo" ? { logo_url: url } : { og_url: url };
      await api.setBranding(patch);
      setBrand((b) => ({ ...b, ...patch }));
      window.dispatchEvent(new Event("forge:brand"));
      setBrandMsg(kind === "logo" ? "Logo saved. It is the tab icon now." : "Share image saved.");
    } catch (x) {
      setBrandMsg((x as Error).message);
    }
    setBrandBusy("");
  }

  async function reset(kind: "logo" | "og") {
    setBrandBusy(kind);
    setBrandMsg("");
    try {
      const patch = kind === "logo" ? { logo_url: null } : { og_url: null };
      await api.setBranding(patch);
      setBrand((b) => ({ ...b, ...patch }));
      window.dispatchEvent(new Event("forge:brand"));
      setBrandMsg("Back to the FORGE placeholder.");
    } catch (x) {
      setBrandMsg((x as Error).message);
    }
    setBrandBusy("");
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="display text-6xl md:text-8xl">Admin</h1>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-card p-4">
            <div className="text-xs uppercase tracking-widest text-muted">{k}</div>
            <div className="display mt-2 text-4xl text-brand">{v}</div>
          </div>
        ))}
      </div>

      {/* Brand */}
      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">Brand</h2>
      <p className="mt-2 text-sm text-muted">
        Upload the club logo and the image that shows when the link is shared. Both fall back to the built-in FORGE
        artwork until you add your own.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
        <div className="rounded-2xl border border-line bg-card p-4">
          <div className="text-xs uppercase tracking-widest text-muted">Logo · tab icon</div>
          <div className="mt-3 flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-line bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logo_url || "/brand/logo.png"} alt="Club logo" className="h-full w-full object-contain" />
            </div>
            <div className="text-xs text-muted">
              Square works best. Anything bigger than 512px is shrunk here before it is saved.
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <label className={`btn btn-primary cursor-pointer ${brandBusy === "logo" ? "opacity-50" : ""}`}>
              {brandBusy === "logo" ? "Uploading..." : brand.logo_url ? "Replace logo" : "Upload logo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={brandBusy !== ""}
                onChange={(e) => upload("logo", e.target.files?.[0])}
              />
            </label>
            {brand.logo_url && (
              <button className="btn btn-ghost" disabled={brandBusy !== ""} onClick={() => reset("logo")}>
                Use placeholder
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-4">
          <div className="text-xs uppercase tracking-widest text-muted">Share image · 1200 x 630</div>
          <div className="mt-3 overflow-hidden rounded-xl border border-line bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.og_url || "/brand/og.png"} alt="Share preview" className="aspect-[1200/630] w-full object-cover" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <label className={`btn btn-primary cursor-pointer ${brandBusy === "og" ? "opacity-50" : ""}`}>
              {brandBusy === "og" ? "Uploading..." : brand.og_url ? "Replace image" : "Upload image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={brandBusy !== ""}
                onChange={(e) => upload("og", e.target.files?.[0])}
              />
            </label>
            {brand.og_url && (
              <button className="btn btn-ghost" disabled={brandBusy !== ""} onClick={() => reset("og")}>
                Use placeholder
              </button>
            )}
          </div>
        </div>
      </div>
      {brandMsg && (
        <p role="status" className="mt-3 text-sm text-brand">
          {brandMsg}
        </p>
      )}

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">Add a class</h2>
      <form onSubmit={add} className="mt-3 grid gap-3 rounded-2xl border border-line bg-card p-4 md:grid-cols-6">
        <input
          className="field md:col-span-2"
          placeholder="Title"
          required
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
        <input className="field" placeholder="Coach" required value={f.coach} onChange={(e) => setF({ ...f, coach: e.target.value })} />
        <input className="field" placeholder="Room" required value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} />
        <input
          className="field md:col-span-2"
          type="datetime-local"
          required
          value={f.when}
          onChange={(e) => setF({ ...f, when: e.target.value })}
        />
        <input
          className="field"
          type="number"
          min={10}
          max={120}
          aria-label="Minutes"
          value={f.duration_min}
          onChange={(e) => setF({ ...f, duration_min: +e.target.value })}
        />
        <input
          className="field"
          type="number"
          min={1}
          max={100}
          aria-label="Capacity"
          value={f.capacity}
          onChange={(e) => setF({ ...f, capacity: +e.target.value })}
        />
        <button className="btn btn-primary md:col-span-2">Add class</button>
        {err && (
          <p role="alert" className="text-sm text-red-400 md:col-span-6">
            {err}
          </p>
        )}
      </form>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">Classes and attendance</h2>
      <ul className="mt-3 max-h-[70vh] divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-card">
        {classes.map((c) => (
          <li key={c.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button className="text-left" onClick={() => toggle(c.id)}>
                <div className="font-semibold">
                  {c.title} <span className="text-muted">· {c.coach}</span>
                </div>
                <div className="text-sm text-muted">
                  {dayLabel(c.starts_at)} {timeLabel(c.starts_at)} · {c.room} · {c.booked_count}/{c.capacity} booked
                </div>
              </button>
              <button
                className="btn btn-ghost"
                onClick={async () => {
                  if (confirm(`Delete ${c.title}? Its bookings are removed.`)) {
                    await api.deleteClass(c.id);
                    setOpen("");
                    await load();
                  }
                }}
              >
                Delete
              </button>
            </div>
            {open === c.id && (
              <ul className="mt-3 space-y-2 rounded-xl bg-black/40 p-3 text-sm">
                {att.map((a) => (
                  <li key={a.booking_id} className="flex items-center justify-between">
                    <span>
                      {a.full_name} <span className="text-muted">{a.email}</span>
                    </span>
                    <button
                      className={`btn ${a.checked_in ? "btn-primary" : "btn-ghost"}`}
                      onClick={async () => {
                        await api.toggleCheckin(a.booking_id);
                        setAtt(await api.attendees(c.id));
                      }}
                    >
                      {a.checked_in ? "Checked in" : "Check in"}
                    </button>
                  </li>
                ))}
                {!att.length && <li className="text-muted">No bookings yet.</li>}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">Members</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-muted">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Plan</th>
              <th className="p-3">Bookings</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-t border-line">
                <td className="p-3">{m.full_name}</td>
                <td className="p-3 text-muted">{m.email}</td>
                <td className="p-3">{PLANS.find((p) => p.id === m.plan_id)?.name ?? "None"}</td>
                <td className="p-3">{m.active_bookings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
