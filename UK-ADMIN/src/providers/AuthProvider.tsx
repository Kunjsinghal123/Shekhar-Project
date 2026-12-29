import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import { queryClient } from "../lib/query-client";

const TOKEN_KEY = "admin_token";
const USER_KEY  = "admin_user";

function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(base64).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")));
  } catch { return null; }
}

function isTokenExpired(decoded: Record<string, unknown>): boolean {
  if (typeof decoded.exp !== "number") return false;
  return Date.now() >= decoded.exp * 1000;
}

function getTimeUntilExpiry(decoded: Record<string, unknown>): number {
  if (typeof decoded.exp !== "number") return -1;
  return decoded.exp * 1000 - Date.now();
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, logout } = useAuthStore();
  const navigate = useNavigate();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleExpiry = (redirect = true) => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    logout();
    queryClient.clear();
    if (redirect) navigate("/login", { replace: true });
  };

  const scheduleExpiry = (decoded: Record<string, unknown>) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const timeout = getTimeUntilExpiry(decoded);
    if (timeout <= 0) return;
    timerRef.current = setTimeout(() => handleExpiry(true), timeout);
  };

  useEffect(() => {
    const token   = localStorage.getItem(TOKEN_KEY);
    const userRaw = localStorage.getItem(USER_KEY);
    if (!token || !userRaw) return;
    const decoded = decodeJwt(token);
    if (!decoded) { handleExpiry(false); return; }
    if (isTokenExpired(decoded)) { handleExpiry(false); return; }
    try {
      setAuth(token, JSON.parse(userRaw));
      scheduleExpiry(decoded);
    } catch { handleExpiry(false); }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY && !e.newValue) {
        if (timerRef.current) clearTimeout(timerRef.current);
        logout(); queryClient.clear(); navigate("/login", { replace: true });
      }
      if (e.key === TOKEN_KEY && e.newValue) {
        const decoded = decodeJwt(e.newValue);
        if (decoded && !isTokenExpired(decoded)) scheduleExpiry(decoded);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return <>{children}</>;
}