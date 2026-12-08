// filepath: src/components/layout/MobileNav.tsx
import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { NAV_ITEMS } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { UserEmail } from "@/components/layout/UserEmail";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ICON_STROKE } from "@/lib/constants";
import { cn } from "@/lib/utils";

function itemClass(active: boolean): string {
  return cn(
    "flex h-full flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
  );
}

export function MobileNav() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div
          className="grid h-16"
          style={{ gridTemplateColumns: `repeat(${NAV_ITEMS.length + 1}, minmax(0, 1fr))` }}
        >
          {NAV_ITEMS.map((item) => {
            const active = item.matches(pathname);
            const Icon = item.icon;
            return (
              <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={itemClass(active)}>
                <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <button type="button" aria-haspopup="dialog" className={itemClass(open)} onClick={() => setOpen(true)}>
            <Ellipsis size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
            More
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
            <SheetDescription className="sr-only">Account details, appearance, and log out.</SheetDescription>
          </SheetHeader>
          <div className="space-y-1">
            <UserEmail />
            <ThemeToggle />
            <LogoutButton onSelect={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
