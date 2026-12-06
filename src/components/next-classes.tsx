"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/data";
import type { GymClass } from "@/lib/types";
import { dayLabel, timeLabel } from "@/lib/fmt";

export function NextClasses() {
  const [rows, setRows] = useState<GymClass[] | null>(null);
  useEffect(() => {
    api
      .listClasses()
      .then((cs) => setRows(cs.filter((c) => new Date(c.starts_at).getTime() > Date.now()).slice(0, 4)))
      .catch(() => setRows([]));
  }, []);

  if (!rows) return <div className="h-56 animate-pulse rounded-3xl border border-line bg-card" />;
  if (!rows.length)
    return <p className="rounded-3xl border border-line bg-card p-6 text-muted">No classes on the board right now.</p>;

  return (
    <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card">
      {rows.map((c) => {
        const left = c.capacity - c.booked_count;
        return (
          <Link
            key={c.id}
            href="/schedule"
            className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-white/5"
          >
            <div className="flex items-center gap-4">
              <div className="display w-16 text-2xl text-brand">{timeLabel(c.starts_at)}</div>
              <div>
                <div className="font-semibold">{c.title}</div>
                <div className="text-sm text-muted">
                  {dayLabel(c.starts_at)} · {c.coach} · {c.room}
                </div>
              </div>
            </div>
            <span className={`text-sm ${left <= 3 ? "text-brand" : "text-muted"}`}>
              {left > 0 ? `${left} spots` : "Full"}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
