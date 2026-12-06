"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/lib/data";
import type { Profile } from "@/lib/types";

type Ctx = {
  profile: Profile | null;
  loading: boolean;
  refresh: () => Promise<void>;
};
const AuthCtx = createContext<Ctx>({
  profile: null,
  loading: true,
  refresh: async () => {},
});
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      setProfile(await api.getProfile());
    } catch {
      setProfile(null);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <AuthCtx.Provider value={{ profile, loading, refresh }}>
      {children}
    </AuthCtx.Provider>
  );
}
