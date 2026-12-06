"use client";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import Link from "next/link";

const BEATS = [
  {
    at: 0.0,
    title: "Show up.",
    text: "Strength, boxing, HIIT and mobility. Forty-five minutes, no excuses.",
  },
  {
    at: 0.35,
    title: "Book it.",
    text: "Pick a class, grab a spot, cancel up to the start. Seats update live.",
  },
  {
    at: 0.7,
    title: "Own it.",
    text: "One membership, every class that fits your week.",
  },
];

function Beat({ i, p }: { i: number; p: MotionValue<number> }) {
  const start = BEATS[i].at,
    end = i === BEATS.length - 1 ? 1 : BEATS[i + 1].at;
  const opacity = useTransform(
    p,
    [Math.max(0, start - 0.05), start + 0.06, end - 0.08, end],
    [i === 0 ? 1 : 0, 1, 1, i === BEATS.length - 1 ? 1 : 0],
  );
  const y = useTransform(
    p,
    [Math.max(0, start - 0.05), start + 0.06],
    [i === 0 ? 0 : 40, 0],
  );
  return (
    <motion.div
      style={{ opacity, y }}
      className="absolute inset-x-0 bottom-[14vh] px-6 md:px-16"
    >
      <h2 className="display text-[18vw] text-white md:text-[9vw]">
        {BEATS[i].title}
      </h2>
      <p className="mt-4 max-w-md text-lg text-white/80">{BEATS[i].text}</p>
      {i === BEATS.length - 1 && (
        <div className="mt-6 flex gap-3">
          <Link href="/schedule" className="btn btn-primary">
            See the schedule
          </Link>
          <Link href="/login" className="btn btn-ghost">
            Join now
          </Link>
        </div>
      )}
    </motion.div>
  );
}

// Scroll position scrubs a muted video. Clips should be encoded with every frame as a keyframe (see README).
export function ScrollVideo() {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>("");
  const [failed, setFailed] = useState(false);
  const { scrollYProgress } = useScroll({
    target: wrap,
    offset: ["start start", "end end"],
  });
  const target = useRef(0);
  const shown = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const pick = () =>
      setSrc(mq.matches ? "/media/hero-mobile.mp4" : "/media/hero-desktop.mp4");
    pick();
    mq.addEventListener("change", pick);
    return () => mq.removeEventListener("change", pick);
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    target.current = Math.min(1, Math.max(0, v));
  });

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const v = video.current;
      if (v && v.duration && Number.isFinite(v.duration)) {
        shown.current += (target.current - shown.current) * 0.12; // ease toward the scroll position
        const t = shown.current * (v.duration - 0.05);
        if (Math.abs(v.currentTime - t) > 0.02) v.currentTime = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [src]);

  return (
    <div ref={wrap} className="relative h-[420vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-black">
        {!failed && src && (
          <video
            key={src}
            ref={video}
            src={src}
            muted
            playsInline
            preload="auto"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {failed && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#ff5a1f55,transparent_60%)]" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-black/40" />
        <div className="absolute left-6 top-24 text-xs font-semibold uppercase tracking-[.3em] text-white/70 md:left-16">
          Forge Athletic Club
        </div>
        {BEATS.map((_, i) => (
          <Beat key={i} i={i} p={scrollYProgress} />
        ))}
        <motion.div
          style={{ opacity: useTransform(scrollYProgress, [0, 0.06], [1, 0]) }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[.3em] text-white/60"
        >
          Scroll
        </motion.div>
      </div>
    </div>
  );
}
