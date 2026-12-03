// filepath: src/features/transfers/hooks.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { TransferRequest } from "@/api/types";
import { createTransfer } from "@/features/transfers/api";
import { accountsQueryKey } from "@/features/accounts/hooks";

export function useCreateTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TransferRequest) => createTransfer(body),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: accountsQueryKey });
      void queryClient.invalidateQueries({
        queryKey: ["accounts", variables.fromAccountId, "transactions"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["accounts", variables.toAccountId, "transactions"],
      });
    },
  });
}
