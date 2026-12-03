// filepath: src/lib/format.ts
const TIMEZONE_SUFFIX = /T.*(Z|[+-]\d{2}:?\d{2})$/i;

// The API sends UTC ISO strings, sometimes without a timezone suffix.
export function parseApiDate(iso: string): Date {
  const normalized = TIMEZONE_SUFFIX.test(iso) ? iso : `${iso}Z`;
  return new Date(normalized);
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

// "12 Mar 2026, 14:05" in the user's local timezone.
export function formatDateTime(iso: string): string {
  const date = parseApiDate(iso);
  return Number.isNaN(date.getTime()) ? "Unknown date" : dateTimeFormatter.format(date);
}

// "12 Mar 2026"
export function formatDate(iso: string): string {
  const date = parseApiDate(iso);
  return Number.isNaN(date.getTime()) ? "Unknown date" : dateFormatter.format(date);
}

// Groups purely numeric account numbers in blocks of 4 for readability.
// Copy and lookups always use the raw value.
export function formatAccountNumber(accountNumber: string): string {
  if (!/^\d+$/.test(accountNumber)) {
    return accountNumber;
  }
  return accountNumber.replace(/(\d{4})(?=\d)/g, "$1 ");
}
