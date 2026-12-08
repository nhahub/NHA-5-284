// filepath: src/components/layout/ThemeToggle.tsx
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ICON_STROKE } from "@/lib/constants";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  return (
    <Button variant="ghost" className={cn("w-full justify-start", className)} onClick={toggle}>
      {isDark ? (
        <Sun size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
      ) : (
        <Moon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
      )}
      {isDark ? "Light mode" : "Dark mode"}
    </Button>
  );
}
