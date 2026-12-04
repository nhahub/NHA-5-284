// filepath: src/features/auth/hooks.ts
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { LoginRequest } from "@/api/types";
import { fetchMe, login, register } from "@/features/auth/api";
import { useAuth } from "@/features/auth/AuthProvider";
import { useSession, type Session } from "@/features/auth/session";

export const meQueryKey = ["me"] as const;

export function useMe() {
  const session = useSession();
  return useQuery({
    queryKey: meQueryKey,
    queryFn: ({ signal }) => fetchMe(signal),
    enabled: session !== null,
  });
}

// POST /auth/login -> store session -> GET /auth/me (primes ["me"]).
// Throws only if the login call itself fails; a failed /auth/me is left to the shell's own
// query (a 401 there already runs the unauthorized flow).
async function performLogin(
  credentials: LoginRequest,
  signIn: (session: Session) => void,
  queryClient: QueryClient,
): Promise<void> {
  const result = await login(credentials);
  signIn({ token: result.token, expiresAt: result.expiresAt });
  try {
    await queryClient.fetchQuery({
      queryKey: meQueryKey,
      queryFn: ({ signal }) => fetchMe(signal),
    });
  } catch {
    /* surfaced by useMe in the shell */
  }
}

// On success PublicOnlyRoute sees the new session and redirects to location.state.from or "/".
export function useLogin() {
  const { signIn } = useAuth();
  const queryClient = useQueryClient();
  return useMutation<void, Error, LoginRequest>({
    mutationFn: (credentials) => performLogin(credentials, signIn, queryClient),
  });
}

export type RegisterOutcome = "logged_in" | "login_failed";

export function useRegister() {
  const { signIn } = useAuth();
  const queryClient = useQueryClient();
  return useMutation<RegisterOutcome, Error, LoginRequest>({
    mutationFn: async (credentials) => {
      await register(credentials);
      try {
        await performLogin(credentials, signIn, queryClient);
        return "logged_in";
      } catch {
        return "login_failed";
      }
    },
  });
}
