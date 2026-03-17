import client from './client';
import type { Budget, BudgetPayload, BudgetProgress } from '@/types/budget';

type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export const budgetsApi = {
  list: () => client.get<Paginated<Budget>>('/budgets/'),
  progress: () => client.get<BudgetProgress[]>('/budgets/progress/'),
  create: (data: BudgetPayload) => client.post<Budget>('/budgets/', data),
  update: (id: number, data: Partial<BudgetPayload>) =>
    client.patch<Budget>(`/budgets/${id}/`, data),
  remove: (id: number) => client.delete(`/budgets/${id}/`),
};
