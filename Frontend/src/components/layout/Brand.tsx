// filepath: src/components/layout/Brand.tsx
import { Landmark } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_NAME, ICON_STROKE } from "@/lib/constants";

export function Brand() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background"
    >
      <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
        <Landmark size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </span>
      <span className="font-display text-lg font-bold">{APP_NAME}</span>
    </Link>
  );
}
