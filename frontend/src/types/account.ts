export type Currency = 'USD' | 'EUR' | 'RUB' | 'GBP';

export interface Account {
  id: number;
  name: string;
  currency: Currency;
  initial_balance: string;
  balance: string;
  created_at: string;
  updated_at: string;
}

export interface AccountPayload {
  name: string;
  currency: Currency;
  initial_balance: string;
}
