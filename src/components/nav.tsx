"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, isDemo } from "@/lib/data";
import { useAuth } from "./auth";

export function Nav() {
  const { profile, refresh } = useAuth();
  const router = useRouter();
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between gap-4 border-b border-line bg-bg/80 px-5 py-3 backdrop-blur md:px-8">
      <div className="flex items-center gap-3">
        <Link href="/" className="display text-2xl text-brand">
          Forge
        </Link>
        {isDemo && (
          <Link
            href="/login"
            title="Demo mode: one-click demo accounts"
            className="rounded-full border border-brand/40 px-2 py-1 text-[10px] font-semibold uppercase tracking-[.18em] text-brand hover:bg-brand/10"
          >
            Demo
          </Link>
        )}
      </div>
      <nav className="flex items-center gap-0.5 text-xs md:gap-3 md:text-sm">
        <Link href="/schedule" className="whitespace-nowrap rounded-full px-2.5 py-2 hover:bg-white/10 md:px-3">
          Schedule
        </Link>
        {profile && (
          <Link href="/account" className="whitespace-nowrap rounded-full px-2.5 py-2 hover:bg-white/10 md:px-3">
            Account
          </Link>
        )}
        {profile?.role === "admin" && (
          <Link href="/admin" className="whitespace-nowrap rounded-full px-2.5 py-2 text-brand hover:bg-white/10 md:px-3">
            Admin
          </Link>
        )}
        {profile ? (
          <button
            className="btn btn-ghost whitespace-nowrap px-3 py-1.5 text-xs md:px-4 md:py-2 md:text-sm"
            onClick={async () => {
              await api.signOut();
              await refresh();
              router.push("/");
            }}
          >
            Sign out
          </button>
        ) : (
          <Link
            href="/login"
            className="btn btn-primary whitespace-nowrap px-3 py-1.5 text-xs md:px-4 md:py-2 md:text-sm"
          >
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
