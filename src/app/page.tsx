import Link from "next/link";
import { ScrollVideo } from "@/components/scroll-video";
import { NextClasses } from "@/components/next-classes";
import { Faq, Marquee, Reveal, Tilt } from "@/components/home-motion";
import { PLANS } from "@/lib/types";

const DISCIPLINES = [
  { n: "01", name: "Strength", line: "Squat, press, pull. Coached sets and a plan that adds weight every week.", meta: "45 min · Studio A · 20 spots" },
  { n: "02", name: "Boxing", line: "Wraps on, gloves up. Footwork, pads and conditioning rounds.", meta: "50 min · The Ring · 12 spots" },
  { n: "03", name: "HIIT", line: "Short intervals, full effort. In and out before your coffee goes cold.", meta: "45 min · Studio B · 16 spots" },
  { n: "04", name: "Mobility", line: "Hips, shoulders, spine. The session that keeps the other three possible.", meta: "40 min · Studio A · 18 spots" },
  { n: "05", name: "Olympic Lifting", line: "Snatch and clean technique on six platforms, small groups only.", meta: "60 min · Platform · 8 spots" },
  { n: "06", name: "Cycle", line: "Forty minutes of climbs and sprints with the lights down.", meta: "40 min · Cycle Room · 14 spots" },
];

const ZONES = [
  { name: "The Ring", detail: "Full-size boxing ring, bag line, 12 people per round." },
  { name: "Platform", detail: "Six lifting platforms with calibrated plates and bars." },
  { name: "Studio A", detail: "Strength racks, dumbbells to 60kg, open floor." },
  { name: "Studio B", detail: "Conditioning rigs, sleds, bikes, rowers." },
  { name: "Cycle Room", detail: "Fourteen bikes, power numbers on every one." },
  { name: "Recovery", detail: "Mobility tools, stretch space, cold shower block." },
];

const COACHES = [
  { initials: "OF", name: "Omar Fathy", role: "Head strength coach", line: "Twelve years under the bar, three national records." },
  { initials: "SN", name: "Salma Nabil", role: "Conditioning", line: "Runs the hardest 45 minutes of your week. Smiles the whole time." },
  { initials: "KA", name: "Karim Adel", role: "Boxing", line: "Ex-national team. Teaches footwork before power." },
  { initials: "NH", name: "Nour Hassan", role: "Mobility", line: "Physio background. Finds the joint you have been ignoring." },
];

const STATS = [
  ["6", "disciplines on the timetable"],
  ["56", "classes every week"],
  ["6am-11pm", "seven days a week"],
  ["12", "coaches on the floor"],
];

const QUOTES = [
  { text: "I came for the boxing and stayed for the strength block. Six months in, my back stopped hurting.", name: "Youssef, member since 2024" },
  { text: "The calendar makes it stupidly easy. Pick a day, pick a time, done. I book the whole week on Sunday.", name: "Mariam, member since 2023" },
  { text: "Coaches actually correct you here. Nobody is left alone with a barbell guessing.", name: "Ahmed, member since 2025" },
];

const FAQ_ITEMS = [
  { q: "Do I need experience?", a: "No. Every class has a scaled version and the coach asks who is new before the warm-up. Strength Foundations is the place to start." },
  { q: "Can I switch classes?", a: "Yes. Cancel in the app any time before the class starts and the seat goes back on the board for someone else." },
  { q: "What does a membership include?", a: "Classes on the timetable, the locker room and the recovery area. Personal training is booked separately with a coach." },
  { q: "Is there a joining fee?", a: "No joining fee, and the first week is free on every plan. Cancel whenever you like." },
];

export default function Home() {
  return (
    <>
      <ScrollVideo />

      <Marquee items={["Strength", "Boxing", "HIIT", "Mobility", "Olympic Lifting", "Cycle"]} />

      {/* Disciplines */}
      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="display text-5xl md:text-7xl">
              What we <span className="text-brand">train</span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              Six disciplines, one timetable. Book whatever fits the day you are having, not the plan you signed up for
              in January.
            </p>
          </div>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DISCIPLINES.map((d, i) => (
            <Reveal key={d.name} delay={i * 0.05}>
              <Tilt className="group h-full rounded-3xl border border-line bg-card p-6 transition-colors hover:border-brand/60 hover:bg-brand/[.07]">
                <div className="flex items-start justify-between">
                  <span className="display text-5xl text-brand/80">{d.n}</span>
                  <span className="rounded-full border border-line px-2 py-1 text-[10px] uppercase tracking-[.2em] text-muted">
                    45-60 min
                  </span>
                </div>
                <h3 className="display mt-6 text-4xl">{d.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/75">{d.line}</p>
                <p className="mt-5 border-t border-line pt-4 text-xs uppercase tracking-[.15em] text-muted">{d.meta}</p>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-line bg-black">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-6 py-14 md:grid-cols-4">
          {STATS.map(([big, small], i) => (
            <Reveal key={small} delay={i * 0.06} className="px-2">
              <div className="display text-5xl text-brand md:text-6xl">{big}</div>
              <div className="mt-2 text-xs uppercase tracking-[.2em] text-muted">{small}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* This week */}
      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[.3em] text-brand">On the board</p>
            <h2 className="display mt-4 text-5xl md:text-6xl">
              Next up at
              <br />
              the club
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
              Seats update live. Book from the calendar, cancel before the start, and the spot goes back on the board.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/schedule" className="btn btn-primary">
                Open the calendar
              </Link>
              <Link href="/login?mode=signup" className="btn btn-ghost">
                Create an account
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <NextClasses />
          </Reveal>
        </div>
      </section>

      {/* The floor */}
      <section className="border-t border-line bg-card/40">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <Reveal>
            <h2 className="display text-5xl md:text-7xl">
              The <span className="text-brand">floor</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
              Two studios, a ring, a platform room and a cycle room. Everything is on one level, so you never lose ten
              minutes walking between sessions.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ZONES.map((z, i) => (
              <Reveal key={z.name} delay={i * 0.04}>
                <div className="flex h-full items-start gap-4 rounded-2xl border border-line bg-bg p-5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand" />
                  <div>
                    <div className="display text-2xl">{z.name}</div>
                    <p className="mt-1 text-sm text-muted">{z.detail}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Coaches */}
      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal>
          <h2 className="display text-5xl md:text-7xl">
            Who <span className="text-brand">coaches</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COACHES.map((c, i) => (
            <Reveal key={c.name} delay={i * 0.05}>
              <div className="h-full rounded-3xl border border-line bg-card p-6">
                <div className="display flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-2xl text-black">
                  {c.initials}
                </div>
                <div className="mt-5 text-lg font-semibold">{c.name}</div>
                <div className="text-xs uppercase tracking-[.2em] text-brand">{c.role}</div>
                <p className="mt-3 text-sm leading-relaxed text-muted">{c.line}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section id="plans" className="border-t border-line bg-black">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <Reveal>
            <h2 className="display text-5xl md:text-7xl">
              Pick your <span className="text-brand">plan</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm text-muted">
              No joining fee, first week free, cancel any time. Prices are sample data in this demo.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PLANS.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <div
                  className={`h-full rounded-3xl border p-6 ${
                    p.id === "plus" ? "border-brand bg-brand/10" : "border-line bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm uppercase tracking-widest text-muted">{p.name}</div>
                    {p.id === "plus" && (
                      <span className="rounded-full bg-brand px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-black">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="display mt-3 text-5xl">
                    {p.price_egp} <span className="text-lg text-muted">EGP / mo</span>
                  </div>
                  <ul className="mt-5 space-y-2 text-sm text-white/80">
                    {p.perks.map((x) => (
                      <li key={x}>+ {x}</li>
                    ))}
                  </ul>
                  <Link
                    href="/login?mode=signup"
                    className={`btn mt-6 w-full ${p.id === "plus" ? "btn-primary" : "btn-ghost"}`}
                  >
                    Choose {p.name}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Quotes */}
      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal>
          <h2 className="display text-5xl md:text-7xl">
            From the <span className="text-brand">members</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {QUOTES.map((q, i) => (
            <Reveal key={q.name} delay={i * 0.06}>
              <figure className="flex h-full flex-col justify-between rounded-3xl border border-line bg-card p-6">
                <blockquote className="text-lg leading-snug text-white/85">&ldquo;{q.text}&rdquo;</blockquote>
                <figcaption className="mt-6 text-xs uppercase tracking-[.2em] text-muted">{q.name}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[.8fr_1.2fr] md:py-28">
          <Reveal>
            <h2 className="display text-5xl md:text-6xl">Questions</h2>
            <p className="mt-4 text-sm text-muted">Anything else, ask at the desk. Someone is there from 6am.</p>
          </Reveal>
          <Reveal delay={0.08}>
            <Faq items={FAQ_ITEMS} />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-line bg-brand text-black">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-16">
          <h2 className="display text-5xl md:text-7xl">Start this week.</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="btn bg-black text-white hover:bg-black/80">
              Create an account
            </Link>
            <Link href="/schedule" className="btn border border-black/40 bg-transparent text-black hover:bg-black/10">
              See the calendar
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
