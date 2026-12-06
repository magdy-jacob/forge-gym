import Link from "next/link";
import { ScrollVideo } from "@/components/scroll-video";
import { PLANS } from "@/lib/types";

export default function Home() {
  return (
    <>
      <ScrollVideo />
      <section className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="display text-5xl md:text-7xl">
          Pick your <span className="text-brand">plan</span>
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.id}
              className={`rounded-3xl border p-6 ${p.id === "plus" ? "border-brand bg-brand/10" : "border-line bg-card"}`}
            >
              <div className="text-sm uppercase tracking-widest text-muted">
                {p.name}
              </div>
              <div className="display mt-3 text-5xl">
                {p.price_egp}{" "}
                <span className="text-lg text-muted">EGP / mo</span>
              </div>
              <ul className="mt-5 space-y-2 text-sm text-white/80">
                {p.perks.map((x) => (
                  <li key={x}>+ {x}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/login?mode=signup" className="btn btn-primary">
            Create a member account
          </Link>
          <Link href="/schedule" className="btn btn-ghost">
            Browse classes
          </Link>
        </div>
      </section>
    </>
  );
}
