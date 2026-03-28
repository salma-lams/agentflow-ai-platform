import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";
import api from "@/lib/axios";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, full_name: string, password: string) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      login: async (email, password) => {
        const { data } = await api.post("/auth/login", { email, password });
        Cookies.set("token", data.token, { expires: 1 });
        set({ user: data.user, isAuthenticated: true });
      },

      register: async (email, full_name, password) => {
        const { data } = await api.post("/auth/register", { email, full_name, password }, { headers: { Authorization: "" } });
        Cookies.set("token", data.token, { expires: 1 });
        set({ user: data.user, isAuthenticated: true });
      },

      logout: () => {
        Cookies.remove("token");
        set({ user: null, isAuthenticated: false });
      },

      fetchMe: async () => {
        const { data } = await api.get("/auth/me");
        set({ user: data, isAuthenticated: true });
      },
    }),
    { name: "agentflow-auth", partialize: (s) => ({ user: s.user, isAuthenticated: s.isAuthenticated }) }
  )
);
