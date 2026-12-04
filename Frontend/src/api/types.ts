// filepath: src/api/types.ts
export interface LoginRequest { email: string; password: string }
export interface LoginResponse { token: string; expiresAt: string }
export interface RegisterRequest { email: string; password: string }
export interface RegisterResponse { userId: string }
export interface MeResponse { userId: string | null; email: string | null; role: string | null }

export interface Account {
  accountId: string;
  accountNumber: string;   // string, max 20 chars
  balance: number;         // decimal(18,4) serialized as JSON number
  currency: string;        // currently always "EGP"
  createdAt: string;
}
export interface CreateAccountResponse { accountId: string; accountNumber: string }
export interface AccountLookupResponse { accountId: string; accountNumber: string }

export interface TransferRequest { fromAccountId: string; toAccountId: string; amount: number }
export interface TransferResponse { transactionId: string }

export interface DepositRequest { amount: number }
export interface DepositResponse { transactionId: string; balance: number }

export interface SeedDemoResponse { accountsCreated: number; transactionsCreated: number }

export interface Transaction {
  id: string;
  fromAccountId: string;
  fromAccountNumber: string;
  toAccountId: string;
  toAccountNumber: string;
  amount: number;
  status: string;          // only "Completed" exists today; unknown values render a neutral badge
  createdAt: string;
}
