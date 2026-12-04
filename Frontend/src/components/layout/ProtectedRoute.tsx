// filepath: src/components/layout/ProtectedRoute.tsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";

export function ProtectedRoute() {
  const { isAuthenticated, endedReason } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Intentional logout: plain /login, nothing to come back to.
    if (endedReason === "signed_out") {
      return <Navigate to="/login" replace />;
    }
    const from = location.pathname + location.search;
    const target = endedReason === "expired" ? "/login?reason=expired" : "/login";
    return <Navigate to={target} replace state={{ from }} />;
  }

  return <Outlet />;
}
