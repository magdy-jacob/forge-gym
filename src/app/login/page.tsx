"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/data";
import { useAuth } from "@/components/auth";

export default function Login() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const { refresh } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (new URLSearchParams(location.search).get("mode") === "signup")
      setMode("signup");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setNote("");
    setBusy(true);
    try {
      if (mode === "signup") {
        await api.signUp(email, password, name);
        await refresh();
        if (process.env.NEXT_PUBLIC_SUPABASE_URL && !(await api.getProfile())) {
          setNote("Check your email to confirm your account, then sign in.");
          setBusy(false);
          return;
        }
      } else await api.signIn(email, password);
      await refresh();
      router.push("/schedule");
    } catch (x) {
      setErr((x as Error).message);
    }
    setBusy(false);
  }
  const quick = async (em: string, pw: string) => {
    setBusy(true);
    try {
      await api.signIn(em, pw);
      await refresh();
      router.push("/schedule");
    } catch (x) {
      setErr((x as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="display text-6xl">
        {mode === "signin" ? "Sign in" : "Join"}
      </h1>
      <form onSubmit={submit} className="mt-8 space-y-3">
        {mode === "signup" && (
          <input
            className="field"
            placeholder="Full name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          className="field"
          type="email"
          placeholder="Email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="field"
          type="password"
          placeholder="Password (6+ characters)"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {err && (
          <p role="alert" className="text-sm text-red-400">
            {err}
          </p>
        )}
        {note && <p className="text-sm text-brand">{note}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
      <button
        className="mt-4 text-sm text-muted underline"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
      >
        {mode === "signin" ? "No account? Join" : "Have an account? Sign in"}
      </button>
      {!process.env.NEXT_PUBLIC_SUPABASE_URL && (
        <div className="mt-10 rounded-2xl border border-line bg-card p-4 text-sm">
          <p className="text-muted">Demo accounts</p>
          <div className="mt-3 flex gap-2">
            <button
              className="btn btn-ghost"
              onClick={() => quick("member@forge.demo", "member123")}
            >
              Try as member
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => quick("admin@forge.demo", "admin123")}
            >
              Try as admin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
