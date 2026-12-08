// filepath: src/components/layout/PublicOnlyRoute.tsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { readFromLocation } from "@/lib/navigation";

export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    return <Navigate to={readFromLocation(location.state) ?? "/"} replace />;
  }

  return <Outlet />;
}
