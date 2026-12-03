// filepath: src/features/transfers/errors.ts
import { isApiError } from "@/api/errors";

// Exact server strings from TransferService; matched against ApiError.serverMessage.
export const TRANSFER_SERVER_ERRORS = {
  amountNotPositive: "Amount must be greater than zero",
  sameAccount: "Cannot transfer to the same account",
  sourceNotFound: "Source account not found",
  destinationNotFound: "Destination account not found",
  insufficientFunds: "Insufficient funds",
  concurrentConflict: "Concurrent transfer conflict, please retry",
} as const;

export type TransferFormField = "fromAccountId" | "toAccountNumber" | "amount";

export type TransferErrorOutcome =
  | { type: "field"; field: TransferFormField; message: string }
  | { type: "forbidden" }
  | { type: "conflict" }
  | { type: "network" }
  | { type: "generic"; message: string };

const FIELD_MESSAGES: ReadonlyArray<readonly [string, TransferFormField, string]> = [
  [TRANSFER_SERVER_ERRORS.amountNotPositive, "amount", "Amount must be greater than zero"],
  [TRANSFER_SERVER_ERRORS.sameAccount, "toAccountNumber", "You can't transfer to the same account"],
  [TRANSFER_SERVER_ERRORS.sourceNotFound, "fromAccountId", "Source account not found"],
  [TRANSFER_SERVER_ERRORS.destinationNotFound, "toAccountNumber", "Destination account not found"],
  [TRANSFER_SERVER_ERRORS.insufficientFunds, "amount", "Insufficient funds"],
];

// A failed transfer attempt commits nothing, so resubmitting the same values is safe.
export function isConflictError(error: unknown): boolean {
  if (!isApiError(error)) return false;
  if (error.status === 409) return true;
  // Older backend builds return 400 with this exact message.
  return error.status === 400 && error.serverMessage === TRANSFER_SERVER_ERRORS.concurrentConflict;
}

export function mapTransferError(error: unknown): TransferErrorOutcome {
  if (!isApiError(error)) {
    return { type: "generic", message: "Unexpected error." };
  }
  if (error.kind === "network") {
    return { type: "network" };
  }
  if (error.kind === "forbidden") {
    return { type: "forbidden" };
  }
  if (isConflictError(error)) {
    return { type: "conflict" };
  }
  const serverMessage = error.serverMessage;
  if (serverMessage !== null) {
    for (const [match, field, message] of FIELD_MESSAGES) {
      if (serverMessage === match) {
        return { type: "field", field, message };
      }
    }
  }
  return { type: "generic", message: error.message };
}
