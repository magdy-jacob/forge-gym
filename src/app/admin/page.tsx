"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/data";
import { useAuth } from "@/components/auth";
import {
  PLANS,
  type Attendee,
  type GymClass,
  type MemberRow,
} from "@/lib/types";
import { dayLabel, timeLabel } from "@/lib/fmt";

export default function Admin() {
  const { profile, loading } = useAuth();
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [open, setOpen] = useState<string>("");
  const [att, setAtt] = useState<Attendee[]>([]);
  const [err, setErr] = useState("");
  const [f, setF] = useState({
    title: "",
    coach: "",
    room: "Studio A",
    when: "",
    duration_min: 45,
    capacity: 15,
  });

  const load = useCallback(async () => {
    const [c, m] = await Promise.all([api.listClasses(), api.listMembers()]);
    setClasses(
      c.filter((x) => new Date(x.starts_at).getTime() > Date.now() - 36e5),
    );
    setMembers(m);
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
  if (profile?.role !== "admin")
    return (
      <p className="p-10">
        Admins only.{" "}
        <Link className="text-brand underline" href="/login">
          Sign in
        </Link>
      </p>
    );

  const upcoming = classes.filter(
    (c) => new Date(c.starts_at).getTime() > Date.now(),
  );
  const seats = upcoming.reduce((s, c) => s + c.capacity, 0),
    booked = upcoming.reduce((s, c) => s + c.booked_count, 0);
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

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="display text-6xl md:text-8xl">Admin</h1>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-card p-4">
            <div className="text-xs uppercase tracking-widest text-muted">
              {k}
            </div>
            <div className="display mt-2 text-4xl text-brand">{v}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">
        Add a class
      </h2>
      <form
        onSubmit={add}
        className="mt-3 grid gap-3 rounded-2xl border border-line bg-card p-4 md:grid-cols-6"
      >
        <input
          className="field md:col-span-2"
          placeholder="Title"
          required
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
        <input
          className="field"
          placeholder="Coach"
          required
          value={f.coach}
          onChange={(e) => setF({ ...f, coach: e.target.value })}
        />
        <input
          className="field"
          placeholder="Room"
          required
          value={f.room}
          onChange={(e) => setF({ ...f, room: e.target.value })}
        />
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

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">
        Classes and attendance
      </h2>
      <ul className="mt-3 max-h-[70vh] divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-card">
        {classes.map((c) => (
          <li key={c.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button className="text-left" onClick={() => toggle(c.id)}>
                <div className="font-semibold">
                  {c.title} <span className="text-muted">· {c.coach}</span>
                </div>
                <div className="text-sm text-muted">
                  {dayLabel(c.starts_at)} {timeLabel(c.starts_at)} · {c.room} ·{" "}
                  {c.booked_count}/{c.capacity} booked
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
                  <li
                    key={a.booking_id}
                    className="flex items-center justify-between"
                  >
                    <span>
                      {a.full_name}{" "}
                      <span className="text-muted">{a.email}</span>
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
                {!att.length && (
                  <li className="text-muted">No bookings yet.</li>
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">
        Members
      </h2>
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
                <td className="p-3">
                  {PLANS.find((p) => p.id === m.plan_id)?.name ?? "None"}
                </td>
                <td className="p-3">{m.active_bookings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
