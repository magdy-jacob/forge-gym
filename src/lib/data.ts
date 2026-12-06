import type { remote as Remote } from "./supabase";

// Demo mode (no Supabase keys) loads the localStorage backend. A connected build never ships it.
export const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL;
type Api = typeof Remote;

const impl: Promise<Api> = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? import("./supabase").then((m) => m.remote)
  : (import("./demo").then((m) => m.demo) as unknown as Promise<Api>);

export const api = new Proxy({} as Api, {
  get:
    (_t, name: string) =>
    async (...args: unknown[]) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ((await impl) as any)[name](...args),
});
