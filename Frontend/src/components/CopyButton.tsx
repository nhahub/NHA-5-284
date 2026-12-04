// filepath: src/components/CopyButton.tsx
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ICON_STROKE } from "@/lib/constants";

const COPIED_RESET_MS = 1500;

interface CopyButtonProps {
  value: string;
  // Used in the accessible label, e.g. "account number".
  label?: string;
  className?: string;
}

export function CopyButton({ value, label = "value", className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    } catch {
      toast.error("Couldn't copy to clipboard.");
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={() => void handleCopy()}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      title={copied ? "Copied" : `Copy ${label}`}
      className={className}
    >
      {copied ? (
        <Check size={14} strokeWidth={ICON_STROKE} aria-hidden="true" className="text-success" />
      ) : (
        <Copy size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
      )}
    </Button>
  );
}
