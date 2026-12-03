// filepath: src/components/ui/sonner.tsx
import { Toaster as SonnerToaster } from "sonner";
import { useTheme } from "@/lib/theme";

export function Toaster() {
  const { theme } = useTheme();
  return <SonnerToaster theme={theme} position="top-center" closeButton />;
}
