// filepath: src/components/layout/AppShell.tsx
import { Outlet } from "react-router-dom";
import { ShellSkeleton } from "@/components/feedback/skeletons";
import { Brand } from "@/components/layout/Brand";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { useMe } from "@/features/auth/hooks";

export function AppShell() {
  const me = useMe();

  // A 401 here runs the unauthorized flow (see AuthProvider); other errors still render the shell.
  if (me.isLoading) {
    return <ShellSkeleton />;
  }

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center border-b bg-card px-4 lg:hidden">
          <Brand />
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1080px] px-4 pb-24 pt-6 focus-visible:outline-none lg:px-8 lg:pb-12 lg:pt-8"
        >
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
