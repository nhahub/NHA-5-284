// filepath: src/components/feedback/skeletons.tsx
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Mirrors the page title row (title + primary action).
export function PageHeaderSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-10 w-36" />
    </div>
  );
}

// Generic bordered card with a few text lines.
export function CardSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-3 rounded-lg border bg-card p-6", className)}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={cn("h-4", index === 0 ? "w-1/3" : "w-full")} />
      ))}
    </div>
  );
}

// Shown while the shell's /auth/me request is loading.
export function ShellSkeleton() {
  return (
    <div className="min-h-dvh" role="status">
      <span className="sr-only">Loading</span>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center px-5">
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="flex-1 space-y-1 px-3 py-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2 border-t p-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </aside>
      <div className="lg:pl-60">
        <div className="flex h-14 items-center border-b bg-card px-4 lg:hidden">
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="mx-auto w-full max-w-[1080px] space-y-6 px-4 pt-6 lg:px-8 lg:pt-8">
          <PageHeaderSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </div>
  );
}
