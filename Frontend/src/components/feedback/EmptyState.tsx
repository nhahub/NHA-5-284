// filepath: src/components/feedback/EmptyState.tsx
import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-12 text-center", className)}>
      <span className="grid size-10 place-items-center rounded-md bg-accent text-accent-foreground">
        <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h2 className="text-lg">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
