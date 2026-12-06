"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/data";
import { useAuth } from "@/components/auth";
import { PLANS, type Booking, type GymClass } from "@/lib/types";
import { dayLabel, timeLabel } from "@/lib/fmt";

export default function Account() {
  const { profile, loading, refresh } = useAuth();
  const [rows, setRows] = useState<{ b: Booking; c: GymClass }[]>([]);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    const [bs, cs] = await Promise.all([api.myBookings(), api.listClasses()]);
    setRows(
      bs
        .map((b) => ({ b, c: cs.find((c) => c.id === b.class_id)! }))
        .filter((r) => r.c)
        .sort((a, b) => a.c.starts_at.localeCompare(b.c.starts_at)),
    );
  }, []);
  useEffect(() => {
    if (profile) void load();
  }, [profile, load]);

  if (loading) return null;
  if (!profile)
    return (
      <p className="p-10">
        Please{" "}
        <Link className="text-brand underline" href="/login">
          sign in
        </Link>
        .
      </p>
    );
  const upcoming = rows.filter(
    (r) => new Date(r.c.starts_at).getTime() >= Date.now(),
  );
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="display text-6xl">
        Hi, {profile.full_name.split(" ")[0] || "member"}
      </h1>
      <h2 className="mt-10 text-sm font-semibold uppercase tracking-[.25em] text-brand">
        Membership
      </h2>
      {err && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {err}
        </p>
      )}
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {PLANS.map((p) => {
          const active = profile.plan_id === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-5 ${active ? "border-brand bg-brand/10" : "border-line bg-card"}`}
            >
              <div className="font-semibold">{p.name}</div>
              <div className="text-sm text-muted">
                {p.price_egp} EGP / month
              </div>
              <button
                className={`btn mt-4 w-full ${active ? "btn-ghost" : "btn-primary"}`}
                disabled={active}
                onClick={async () => {
                  setErr("");
                  try {
                    await api.setPlan(p.id);
                    await refresh();
                  } catch (e) {
                    setErr((e as Error).message);
                  }
                }}
              >
                {active ? "Current plan" : "Choose"}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Demo only: no payment is taken.</p>
      <h2 className="mt-12 text-sm font-semibold uppercase tracking-[.25em] text-brand">
        My bookings
      </h2>
      <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card">
        {upcoming.map(({ b, c }) => (
          <li
            key={b.id}
            className="flex items-center justify-between gap-3 p-4"
          >
            <div>
              <div className="font-semibold">{c.title}</div>
              <div className="text-sm text-muted">
                {dayLabel(c.starts_at)} · {timeLabel(c.starts_at)} · {c.room}
              </div>
            </div>
            <button
              className="btn btn-ghost"
              onClick={async () => {
                await api.cancel(b.id);
                await load();
              }}
            >
              Cancel
            </button>
          </li>
        ))}
        {!upcoming.length && (
          <li className="p-4 text-muted">
            Nothing booked.{" "}
            <Link className="text-brand underline" href="/schedule">
              Browse classes
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}
