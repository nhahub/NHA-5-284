// filepath: src/lib/navigation.ts
// Reads the post-login destination from router location state without casts.
// Only same-origin absolute paths are accepted.
export function readFromLocation(state: unknown): string | null {
  if (typeof state !== "object" || state === null) return null;
  if (!("from" in state)) return null;
  const from = state.from;
  if (typeof from !== "string") return null;
  if (!from.startsWith("/") || from.startsWith("//")) return null;
  return from;
}
