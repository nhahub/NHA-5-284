// filepath: src/components/layout/UserEmail.tsx
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks";

export function UserEmail() {
  const me = useMe();

  if (me.isLoading) {
    return <Skeleton className="mx-3 h-4 w-40" />;
  }

  const email = me.data?.email ?? null;
  const fallback = me.isError ? "Profile unavailable" : "Signed in";

  return (
    <p className="truncate px-3 text-xs text-muted-foreground" title={email ?? undefined}>
      {email ?? fallback}
    </p>
  );
}
