export type BudgetPeriod = 'monthly' | 'quarterly' | 'yearly';

export interface Budget {
  id: number;
  category: number;
  category_name: string;
  category_icon: string;
  category_color: string;
  amount_limit: string;
  period: BudgetPeriod;
  start_date: string;
}

export interface BudgetProgress extends Budget {
  period_start: string;
  period_end: string;
  spent: string;
  remaining: string;
  percentage: number;
  is_over: boolean;
}

export interface BudgetPayload {
  category: number;
  amount_limit: string;
  period: BudgetPeriod;
  start_date: string;
}
