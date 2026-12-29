import type { User } from "../store/auth.store";

const TOKEN_KEY = "admin_token";
const USER_KEY  = "admin_user";

export function getToken(): string | null { return localStorage.getItem(TOKEN_KEY); }
export function setToken(token: string): void { localStorage.setItem(TOKEN_KEY, token); }

export function getUser(): User | null {
  try { const raw = localStorage.getItem(USER_KEY); return raw ? (JSON.parse(raw) as User) : null; }
  catch { return null; }
}
export function setUser(user: User): void { localStorage.setItem(USER_KEY, JSON.stringify(user)); }
export function setAuth(token: string, user: User): void { setToken(token); setUser(user); }
export function clearAuth(): void { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }
export function isAuthenticated(): boolean { return !!getToken(); }

interface JwtPayload { exp?: number; sub?: number | string; role?: string; iat?: number; [key: string]: unknown; }

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(base64).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join(""))) as JwtPayload;
  } catch { return null; }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeJwt(token);
  if (!payload?.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

export function getTokenExpiry(token: string): number | null {
  const payload = decodeJwt(token);
  return payload?.exp ? payload.exp * 1000 : null;
}

export function msUntilExpiry(token: string): number {
  const expiry = getTokenExpiry(token);
  if (!expiry) return -1;
  return Math.max(0, expiry - Date.now());
}