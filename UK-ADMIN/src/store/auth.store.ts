import { create } from "zustand";

export type UserRole = "ADMIN" | "SUPER_ADMIN" | string;

export interface User {
  id: number;
  role: UserRole;
  name?: string;
  email?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: User) => void;
  updateUser: (patch: Partial<User>) => void;
  logout: () => void;
  initialize: () => void;
}

const TOKEN_KEY = "admin_token";
const USER_KEY = "admin_user";

function safeParse<T>(value: string): T | null {
  try { return JSON.parse(value) as T; } catch { return null; }
}

function readStorage(): { token: string; user: User } | null {
  if (typeof window === "undefined") return null;
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const userRaw = localStorage.getItem(USER_KEY);
    if (!token || !userRaw) return null;
    const user = safeParse<User>(userRaw);
    if (!user) return null;
    return { token, user };
  } catch { return null; }
}

function clearStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,

  initialize: () => {
    if (get().isAuthenticated) return;
    const stored = readStorage();
    if (!stored) return;
    set({ token: stored.token, user: stored.user, isAuthenticated: true });
  },

  setAuth: (token, user) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    set({ token, user, isAuthenticated: true });
  },

  updateUser: (patch) => {
    const current = get().user;
    if (!current) return;
    const updated = { ...current, ...patch };
    if (typeof window !== "undefined") localStorage.setItem(USER_KEY, JSON.stringify(updated));
    set({ user: updated });
  },

  logout: () => {
    clearStorage();
    set({ token: null, user: null, isAuthenticated: false });
  },
}));

export const getAuthToken = () => useAuthStore.getState().token;
export const getAuthUser = () => useAuthStore.getState().user;
export const isAdmin = () => { const role = useAuthStore.getState().user?.role; return role === "ADMIN" || role === "SUPER_ADMIN"; };
export const isSuperAdmin = () => useAuthStore.getState().user?.role === "SUPER_ADMIN";