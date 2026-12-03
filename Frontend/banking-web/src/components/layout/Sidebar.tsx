// filepath: src/components/layout/Sidebar.tsx
import { Link, useLocation } from "react-router-dom";
import { Brand } from "@/components/layout/Brand";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { NAV_ITEMS } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { UserEmail } from "@/components/layout/UserEmail";
import { ICON_STROKE } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-card lg:flex">
      <div className="flex h-16 items-center px-5">
        <Brand />
      </div>
      <nav aria-label="Primary" className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const active = item.matches(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-150 ease-out",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t p-3">
        <UserEmail />
        <ThemeToggle />
        <LogoutButton />
      </div>
    </aside>
  );
}
