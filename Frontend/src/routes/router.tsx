// filepath: src/routes/router.tsx
import { createBrowserRouter, type RouteObject } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { PublicOnlyRoute } from "@/components/layout/PublicOnlyRoute";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { AccountsPage } from "@/features/accounts/pages/AccountsPage";
import { AccountDetailPage } from "@/features/transactions/pages/AccountDetailPage";
import { TransferPage } from "@/features/transfers/pages/TransferPage";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { RootLayout } from "@/routes/RootLayout";

const publicRoutes: RouteObject[] = [
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
];

const protectedRoutes: RouteObject[] = [
  { path: "/", element: <DashboardPage /> },
  { path: "/accounts", element: <AccountsPage /> },
  { path: "/accounts/:accountId", element: <AccountDetailPage /> },
  { path: "/transfer", element: <TransferPage /> },
];

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { element: <PublicOnlyRoute />, children: publicRoutes },
      {
        element: <ProtectedRoute />,
        children: [{ element: <AppShell />, children: protectedRoutes }],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
