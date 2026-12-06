"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/lib/data";
import { useAuth } from "@/components/auth";
import type { Booking, GymClass } from "@/lib/types";
import { dayLabel, timeLabel } from "@/lib/fmt";

const WEEKDAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

// Saturday-first grid: enough whole weeks to cover the month.
function buildGrid(month: Date) {
  const first = startOfMonth(month);
  const offset = (first.getDay() + 1) % 7; // Sat = 0
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  const cells: { date: Date; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push({ date: d, inMonth: d.getMonth() === month.getMonth() });
  }
  const lastRow = cells.slice(35);
  return lastRow.some((c) => c.inMonth) ? cells : cells.slice(0, 35);
}

export default function Schedule() {
  const { profile, loading } = useAuth();
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [mine, setMine] = useState<Booking[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState("");
  // The current time is read after mount: reading it during prerender is not allowed.
  const [clock, setClock] = useState<{ day: string; dayStart: number; now: number } | null>(null);
  const [cursor, setCursor] = useState<Date | null>(null);
  const [selected, setSelected] = useState<Date | null>(null);

  const readClock = useCallback(() => {
    const n = new Date();
    setClock({
      day: ymd(n),
      dayStart: new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(),
      now: n.getTime(),
    });
    return n;
  }, []);
  useEffect(() => {
    setCursor(startOfMonth(readClock()));
  }, [readClock]);

  const load = useCallback(async () => {
    setClasses(await api.listClasses());
    setMine(profile ? await api.myBookings() : []);
    readClock();
  }, [profile, readClock]);
  useEffect(() => {
    if (!loading) void load();
  }, [loading, load]);

  const byDay = useMemo(() => {
    const m = new Map<string, GymClass[]>();
    for (const c of classes) {
      const k = ymd(new Date(c.starts_at));
      m.set(k, [...(m.get(k) ?? []), c]);
    }
    return m;
  }, [classes]);

  const cells = useMemo(() => (cursor ? buildGrid(cursor) : []), [cursor]);
  const dayClasses = selected ? (byDay.get(ymd(selected)) ?? []) : [];

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [selected]);

  async function act(c: GymClass, booking?: Booking) {
    setBusyId(c.id);
    setMsg(null);
    try {
      if (booking) {
        await api.cancel(booking.id);
        setMsg({ ok: true, text: `Cancelled ${c.title}.` });
      } else {
        await api.book(c.id);
        setMsg({ ok: true, text: `Booked ${c.title}, ${dayLabel(c.starts_at)} ${timeLabel(c.starts_at)}.` });
      }
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusyId("");
  }

  function openDay(d: Date) {
    setMsg(null);
    setSelected(d);
  }

  if (!clock || !cursor) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-12">
        <h1 className="display text-6xl md:text-8xl">Schedule</h1>
        <div className="mt-10 h-[420px] animate-pulse rounded-3xl border border-line bg-card" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="display text-6xl md:text-8xl">Schedule</h1>
      <p className="mt-3 max-w-lg text-sm text-muted">
        Pick a day, then a time. Seats update live and cancel any time before the class starts.
      </p>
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

      {/* Month header */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-3xl md:text-4xl">
          {cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        </h2>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-ghost"
            aria-label="Previous month"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          >
            &lsaquo;
          </button>
          <button className="btn btn-ghost" onClick={() => setCursor(startOfMonth(new Date(clock.now)))}>
            Today
          </button>
          <button
            className="btn btn-ghost"
            aria-label="Next month"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          >
            &rsaquo;
          </button>
        </div>
      </div>

      {/* Calendar */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-card">
        <div className="grid grid-cols-7 border-b border-line text-[10px] uppercase tracking-[.2em] text-muted">
          {WEEKDAYS.map((w) => (
            <div key={w} className="px-1 py-3 text-center">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px bg-line">
          {cells.map(({ date, inMonth }) => {
            const key = ymd(date);
            const list = byDay.get(key) ?? [];
            const isToday = key === clock.day;
            const past = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() < clock.dayStart;
            const bookable = list.filter((c) => new Date(c.starts_at).getTime() > clock.now);
            const count = bookable.length === 1 ? "1 class" : `${bookable.length} classes`;
            return (
              <button
                key={key}
                onClick={() => openDay(date)}
                aria-label={`${dayLabel(date.toISOString())}, ${count}`}
                className={`group relative flex min-h-[72px] flex-col items-start gap-1 bg-bg p-2 text-left transition-colors hover:bg-white/[.06] md:min-h-[104px] md:p-3 ${
                  inMonth ? "" : "opacity-35"
                } ${past ? "text-muted" : ""}`}
              >
                <span className={`display text-xl md:text-2xl ${isToday ? "text-brand" : ""}`}>{date.getDate()}</span>
                {bookable.length > 0 ? (
                  <>
                    <span className="hidden text-[11px] text-muted md:block">{count}</span>
                    <span className="flex flex-wrap gap-1">
                      {bookable.slice(0, 4).map((c) => (
                        <span key={c.id} className="h-1.5 w-1.5 rounded-full bg-brand/80" />
                      ))}
                    </span>
                  </>
                ) : (
                  <span className="hidden text-[11px] text-muted/70 md:block">rest day</span>
                )}
                {isToday && (
                  <span className="absolute inset-x-2 bottom-2 hidden text-[9px] font-semibold uppercase tracking-[.18em] text-brand md:block">
                    Today
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">A dot is a class. Tap any day to see its times and book.</p>

      {/* Day modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm md:items-center md:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Classes on ${dayLabel(selected.toISOString())}`}
              className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-card p-5 md:max-w-2xl md:rounded-3xl md:p-7"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-brand">
                    {selected.toLocaleDateString("en-GB", { weekday: "long" })}
                  </p>
                  <h3 className="display mt-1 text-4xl">
                    {selected.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
                  </h3>
                </div>
                <button className="btn btn-ghost" onClick={() => setSelected(null)} aria-label="Close">
                  Close
                </button>
              </div>

              {msg && (
                <p
                  role="status"
                  className={`mt-4 rounded-xl p-3 text-sm ${
                    msg.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {msg.text}
                </p>
              )}

              <ul className="mt-5 divide-y divide-line rounded-2xl border border-line bg-bg">
                {dayClasses.map((c) => {
                  const b = mine.find((x) => x.class_id === c.id);
                  const left = c.capacity - c.booked_count;
                  const full = left <= 0;
                  const started = new Date(c.starts_at).getTime() < clock.now;
                  return (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div className="flex items-center gap-4">
                        <div className={`display w-16 text-2xl ${started ? "text-muted" : "text-brand"}`}>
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
                          className={`text-sm ${
                            started ? "text-muted" : full ? "text-red-400" : left <= 3 ? "text-brand" : "text-muted"
                          }`}
                        >
                          {started ? "Finished" : full ? "Full" : `${left} spots`}
                        </span>
                        {profile ? (
                          b ? (
                            <button className="btn btn-ghost" disabled={busyId === c.id} onClick={() => act(c, b)}>
                              Cancel
                            </button>
                          ) : (
                            <button
                              className="btn btn-primary"
                              disabled={full || started || busyId === c.id}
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
                {!dayClasses.length && <li className="p-6 text-sm text-muted">No classes on this day. Pick another square.</li>}
              </ul>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <Link href="/account" className="text-xs uppercase tracking-[.2em] text-muted hover:text-brand">
                  My bookings
                </Link>
                <Link href="/login?mode=signup" className="text-xs uppercase tracking-[.2em] text-brand hover:underline">
                  Join FORGE
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
