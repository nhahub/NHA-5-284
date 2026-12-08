// filepath: src/components/ui/alert.tsx
import type { ComponentProps } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "warning" | "destructive" | "success";

interface VariantConfig {
  container: string;
  icon: string;
  Icon: LucideIcon;
  role: "alert" | "status";
}

const VARIANTS: Record<AlertVariant, VariantConfig> = {
  info: { container: "border-border bg-accent text-accent-foreground", icon: "text-accent-foreground", Icon: Info, role: "status" },
  warning: { container: "border-warning/40 bg-card text-foreground", icon: "text-warning", Icon: TriangleAlert, role: "alert" },
  destructive: { container: "border-destructive/40 bg-card text-foreground", icon: "text-destructive", Icon: CircleAlert, role: "alert" },
  success: { container: "border-success/40 bg-card text-foreground", icon: "text-success", Icon: CircleCheck, role: "status" },
};

export interface AlertProps extends ComponentProps<"div"> {
  variant?: AlertVariant;
}

export function Alert({ variant = "info", className, children, ...props }: AlertProps) {
  const config = VARIANTS[variant];
  return (
    <div role={config.role} className={cn("flex gap-3 rounded-md border p-3 text-sm", config.container, className)} {...props}>
      <config.Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={cn("mt-0.5 shrink-0", config.icon)} />
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("font-medium leading-5", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("leading-5", className)} {...props} />;
}
