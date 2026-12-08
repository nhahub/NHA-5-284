// filepath: src/components/feedback/ErrorState.tsx
import { CircleAlert } from "lucide-react";
import { isApiError } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { ICON_STROKE } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  error: unknown;
  title?: string;
  // Omit for terminal errors (404/403) where retrying makes no sense.
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ error, title = "Something went wrong", onRetry, className }: ErrorStateProps) {
  const message = isApiError(error) ? error.message : "Unexpected error.";
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-start gap-4 rounded-lg border bg-card p-6 sm:flex-row sm:items-center", className)}
    >
      <CircleAlert size={18} strokeWidth={ICON_STROKE} className="shrink-0 text-destructive" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h2 className="text-lg">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
