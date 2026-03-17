import client from './client';
import type { Account, AccountPayload } from '@/types/account';

type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export const accountsApi = {
  list: () => client.get<Paginated<Account>>('/accounts/'),
  create: (data: AccountPayload) => client.post<Account>('/accounts/', data),
  update: (id: number, data: Partial<AccountPayload>) =>
    client.patch<Account>(`/accounts/${id}/`, data),
  remove: (id: number) => client.delete(`/accounts/${id}/`),
};
