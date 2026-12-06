"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/data";
import { useAuth } from "@/components/auth";
import type { Booking, GymClass } from "@/lib/types";
import { dayKey, dayLabel, timeLabel } from "@/lib/fmt";

export default function Schedule() {
  const { profile, loading } = useAuth();
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [mine, setMine] = useState<Booking[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setClasses(await api.listClasses());
    setMine(profile ? await api.myBookings() : []);
  }, [profile]);
  useEffect(() => {
    if (!loading) void load();
  }, [loading, load]);

  const groups = useMemo(() => {
    const m = new Map<string, GymClass[]>();
    for (const c of classes) {
      if (new Date(c.starts_at).getTime() < Date.now()) continue;
      const k = dayKey(c.starts_at);
      m.set(k, [...(m.get(k) ?? []), c]);
    }
    return [...m.values()];
  }, [classes]);

  async function act(c: GymClass, booking?: Booking) {
    setBusyId(c.id);
    setMsg(null);
    try {
      if (booking) {
        await api.cancel(booking.id);
        setMsg({ ok: true, text: `Cancelled ${c.title}.` });
      } else {
        await api.book(c.id);
        setMsg({
          ok: true,
          text: `Booked ${c.title}, ${dayLabel(c.starts_at)} ${timeLabel(c.starts_at)}.`,
        });
      }
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusyId("");
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="display text-6xl md:text-8xl">Schedule</h1>
      {!profile && !loading && (
        <p className="mt-4 text-muted">
          <Link className="text-brand underline" href="/login">
            Sign in
          </Link>{" "}
          to book a class.
        </p>
      )}
      {profile && !profile.plan_id && (
        <p className="mt-4 rounded-xl border border-brand/40 bg-brand/10 p-3 text-sm">
          You need a plan before booking.{" "}
          <Link className="text-brand underline" href="/account">
            Choose one
          </Link>
          .
        </p>
      )}
      {msg && (
        <p
          role="status"
          className={`mt-4 rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}
        >
          {msg.text}
        </p>
      )}
      <div className="mt-10 space-y-10">
        {groups.map((g) => (
          <section key={g[0].id}>
            <h2 className="text-sm font-semibold uppercase tracking-[.25em] text-brand">
              {dayLabel(g[0].starts_at)}
            </h2>
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card">
              {g.map((c) => {
                const b = mine.find((x) => x.class_id === c.id);
                const full = c.booked_count >= c.capacity;
                const left = c.capacity - c.booked_count;
                return (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="display w-20 text-3xl">
                        {timeLabel(c.starts_at)}
                      </div>
                      <div>
                        <div className="font-semibold">{c.title}</div>
                        <div className="text-sm text-muted">
                          {c.coach} · {c.room} · {c.duration_min} min
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm ${full ? "text-red-400" : left <= 3 ? "text-brand" : "text-muted"}`}
                      >
                        {full ? "Full" : `${left} spots left`}
                      </span>
                      {profile ? (
                        b ? (
                          <button
                            className="btn btn-ghost"
                            disabled={busyId === c.id}
                            onClick={() => act(c, b)}
                          >
                            Cancel
                          </button>
                        ) : (
                          <button
                            className="btn btn-primary"
                            disabled={full || busyId === c.id}
                            onClick={() => act(c)}
                          >
                            Book
                          </button>
                        )
                      ) : (
                        <Link href="/login" className="btn btn-ghost">
                          Sign in
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!groups.length && !loading && (
          <p className="text-muted">No upcoming classes.</p>
        )}
      </div>
    </div>
  );
}
