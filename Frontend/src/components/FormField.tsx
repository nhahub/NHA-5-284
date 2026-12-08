// filepath: src/components/FormField.tsx
import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Props to spread onto the control so it is labelled, described, and flagged when invalid.
export interface FieldControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string;
}

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  labelAction?: ReactNode;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

export function FormField({ id, label, error, hint, labelAction, className, children }: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = error !== undefined && error !== "";

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      {children({
        id,
        "aria-invalid": hasError,
        "aria-describedby": hint ? `${hintId} ${errorId}` : errorId,
      })}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {/* Always mounted so screen readers announce errors as they appear. */}
      <div id={errorId} aria-live="polite">
        {hasError ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}
