export interface SummaryData {
  income: string;
  expense: string;
  net: string;
  total_balance: string;
  period_start: string;
  period_end: string;
}

export interface CategoryData {
  category_id: number;
  category_name: string;
  category_color: string;
  category_icon: string;
  amount: string;
  percentage: number;
}

export interface MonthlyData {
  month: string;
  income: number;
  expense: number;
}

export interface NetWorthData {
  month: string;
  balance: number;
}

export interface AnalyticsFilters {
  date_from: string;
  date_to: string;
}
