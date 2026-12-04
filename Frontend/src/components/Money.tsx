// filepath: src/components/Money.tsx
import { cn } from "@/lib/utils";
import { formatScaledMoney, toScaled } from "@/lib/money";

export type MoneyTone = "plain" | "credit" | "debit";

interface MoneyProps {
  value: number | string;
  currency: string;
  // credit = incoming money "+" in success green; debit = outgoing "−" in foreground.
  tone?: MoneyTone;
  className?: string;
}

export function Money({ value, currency, tone = "plain", className }: MoneyProps) {
  const formatted = formatScaledMoney(toScaled(value), currency);
  const sign = tone === "credit" ? "+" : tone === "debit" ? "\u2212" : "";
  return (
    <span
      className={cn(
        "font-mono tabular-nums",
        tone === "credit" ? "text-success" : "text-foreground",
        className,
      )}
    >
      {sign}
      {formatted}
    </span>
  );
}
