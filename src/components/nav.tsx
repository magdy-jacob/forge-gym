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
      <Link href="/" className="display text-2xl text-brand">
        Forge
      </Link>
      <nav className="flex items-center gap-1 text-sm md:gap-3">
        <Link
          href="/schedule"
          className="rounded-full px-3 py-2 hover:bg-white/10"
        >
          Schedule
        </Link>
        {profile && (
          <Link
            href="/account"
            className="rounded-full px-3 py-2 hover:bg-white/10"
          >
            My account
          </Link>
        )}
        {profile?.role === "admin" && (
          <Link
            href="/admin"
            className="rounded-full px-3 py-2 text-brand hover:bg-white/10"
          >
            Admin
          </Link>
        )}
        {profile ? (
          <button
            className="btn btn-ghost"
            onClick={async () => {
              await api.signOut();
              await refresh();
              router.push("/");
            }}
          >
            Sign out
          </button>
        ) : (
          <Link href="/login" className="btn btn-primary">
            Sign in
          </Link>
        )}
      </nav>
      {isDemo && <span className="sr-only">Demo mode</span>}
    </header>
  );
}
