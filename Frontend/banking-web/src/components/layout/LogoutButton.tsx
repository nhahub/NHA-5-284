// filepath: src/components/layout/LogoutButton.tsx
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/AuthProvider";
import { ICON_STROKE } from "@/lib/constants";

export function LogoutButton({ onSelect }: { onSelect?: () => void }) {
  const { logout } = useAuth();
  return (
    <Button
      variant="ghost"
      className="w-full justify-start"
      onClick={() => {
        onSelect?.();
        logout();
      }}
    >
      <LogOut size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
      Log out
    </Button>
  );
}
