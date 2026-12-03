// filepath: src/lib/money.ts
// Money is never computed with JS floats. Amounts are converted to bigint at scale 10^4
// (matching decimal(18,4)); arithmetic and comparisons happen on those bigints.

const SCALE_DIGITS = 4;

export function toScaled(value: number | string): bigint {
  if (typeof value === "string" && value.trim() === "") {
    throw new RangeError("Invalid monetary value: empty string");
  }
  const numeric = typeof value === "string" ? Number(value.trim()) : value;
  if (!Number.isFinite(numeric)) {
    throw new RangeError(`Invalid monetary value: ${String(value)}`);
  }

  const fixed = numeric.toFixed(SCALE_DIGITS);
  if (fixed.includes("e")) {
    throw new RangeError(`Monetary value out of range: ${String(value)}`);
  }

  const negative = fixed.startsWith("-");
  const unsigned = negative ? fixed.slice(1) : fixed;
  const [whole = "0", fraction = ""] = unsigned.split(".");
  const magnitude = BigInt(whole + fraction.padEnd(SCALE_DIGITS, "0"));
  return negative ? -magnitude : magnitude;
}

export function scaledToDecimalString(scaled: bigint): string {
  const negative = scaled < 0n;
  const digits = (negative ? -scaled : scaled).toString().padStart(SCALE_DIGITS + 1, "0");
  const whole = digits.slice(0, -SCALE_DIGITS);
  const fraction = digits.slice(-SCALE_DIGITS);
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

export function sumScaled(values: readonly (number | string)[]): bigint {
  let total = 0n;
  for (const value of values) {
    total += toScaled(value);
  }
  return total;
}

const formatterCache = new Map<string, Intl.NumberFormat>();

function formatDisplayNumber(displayValue: number, currency: string): string {
  try {
    let formatter = formatterCache.get(currency);
    if (formatter === undefined) {
      formatter = new Intl.NumberFormat("en-EG", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
      });
      formatterCache.set(currency, formatter);
    }
    return formatter.format(displayValue);
  } catch {
    return `${String(displayValue)} ${currency}`;
  }
}

// Display only: the number is parsed from a decimal string, never computed.
export function formatMoney(value: number | string, currency: string): string {
  return formatDisplayNumber(Number(value), currency);
}

export function formatScaledMoney(scaled: bigint, currency: string): string {
  return formatDisplayNumber(Number(scaledToDecimalString(scaled)), currency);
}
