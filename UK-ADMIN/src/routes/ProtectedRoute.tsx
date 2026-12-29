import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import { useAuthStore } from "../store/auth.store";

type Props = {
  children?: ReactNode;
  allowedRoles?: string[];
  redirectTo?: string;
  unauthorizedRedirect?: string;
};

export default function ProtectedRoute({
  children,
  allowedRoles = ["ADMIN", "SUPER_ADMIN"],
  redirectTo = "/login",
  unauthorizedRedirect = "/unauthorized",
}: Props) {
  const location = useLocation();
  const initialize = useAuthStore((s) => s.initialize);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const [ready, setReady] = useState(false);

  useEffect(() => { initialize(); setReady(true); }, []);

  if (!ready) return null;

  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to={unauthorizedRedirect} replace state={{ from: location.pathname, role: user.role }} />;
  }

  return children ? <>{children}</> : <Outlet />;
}