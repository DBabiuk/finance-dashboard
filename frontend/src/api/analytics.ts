import client from './client';
import type {
  SummaryData,
  CategoryData,
  MonthlyData,
  NetWorthData,
  AnalyticsFilters,
} from '@/types/analytics';

const params = (filters: AnalyticsFilters) => ({
  date_from: filters.date_from,
  date_to: filters.date_to,
});

export const analyticsApi = {
  summary: (filters: AnalyticsFilters) =>
    client.get<SummaryData>('/analytics/summary/', { params: params(filters) }),
  byCategory: (filters: AnalyticsFilters) =>
    client.get<CategoryData[]>('/analytics/by-category/', { params: params(filters) }),
  monthly: (filters: AnalyticsFilters) =>
    client.get<MonthlyData[]>('/analytics/monthly/', { params: params(filters) }),
  netWorth: () => client.get<NetWorthData[]>('/analytics/net-worth/'),
};
