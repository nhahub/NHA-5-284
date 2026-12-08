// filepath: src/features/transfers/api.ts
import { request } from "@/api/client";
import type { TransferRequest, TransferResponse } from "@/api/types";

export function createTransfer(body: TransferRequest): Promise<TransferResponse> {
  return request<TransferResponse>("/transfers", { method: "POST", body });
}
