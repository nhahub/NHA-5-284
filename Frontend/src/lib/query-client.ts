// filepath: src/lib/query-client.ts
import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "@/api/errors";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) =>
        failureCount < 1 && isApiError(error) && (error.kind === "network" || error.kind === "server"),
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
});
