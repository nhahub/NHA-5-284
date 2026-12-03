// filepath: src/components/layout/nav.ts
import { ArrowLeftRight, LayoutDashboard, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  matches: (pathname: string) => boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    matches: (pathname) => pathname === "/",
  },
  {
    to: "/accounts",
    label: "Accounts",
    icon: Wallet,
    matches: (pathname) => pathname === "/accounts" || pathname.startsWith("/accounts/"),
  },
  {
    to: "/transfer",
    label: "Transfer",
    icon: ArrowLeftRight,
    matches: (pathname) => pathname.startsWith("/transfer"),
  },
];
