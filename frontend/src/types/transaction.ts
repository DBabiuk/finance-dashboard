export type TransactionType = 'income' | 'expense' | 'transfer';

export interface Transaction {
  id: number;
  account: number;
  account_name: string;
  account_currency: string;
  category: number | null;
  category_name: string | null;
  category_color: string | null;
  category_icon: string | null;
  amount: string;
  type: TransactionType;
  date: string;
  note: string;
  is_recurring: boolean;
  transfer_pair: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionPayload {
  account: number;
  category: number | null;
  amount: string;
  type: TransactionType;
  date: string;
  note: string;
  is_recurring: boolean;
  transfer_to_account?: number | null;
}

export interface TransactionFilters {
  type: string;
  account: string;
  category: string;
  date_from: string;
  date_to: string;
  page: number;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
