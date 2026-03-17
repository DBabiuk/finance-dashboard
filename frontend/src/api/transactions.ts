import client from './client';
import type {
  Transaction,
  TransactionPayload,
  TransactionFilters,
  PaginatedResponse,
} from '@/types/transaction';

export const transactionsApi = {
  list: (filters: Partial<TransactionFilters>) => {
    const params: Record<string, string> = {};
    if (filters.type) params.type = filters.type;
    if (filters.account) params.account = filters.account;
    if (filters.category) params.category = filters.category;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    if (filters.page && filters.page > 1) params.page = String(filters.page);
    return client.get<PaginatedResponse<Transaction>>('/transactions/', { params });
  },
  create: (data: TransactionPayload) => client.post<Transaction>('/transactions/', data),
  update: (id: number, data: Partial<TransactionPayload>) =>
    client.patch<Transaction>(`/transactions/${id}/`, data),
  remove: (id: number) => client.delete(`/transactions/${id}/`),
};
