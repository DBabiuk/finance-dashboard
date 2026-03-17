import client from './client';
import type { Category, CategoryPayload } from '@/types/category';

export const categoriesApi = {
  list: () => client.get<Category[]>('/categories/'),
  create: (data: CategoryPayload) => client.post<Category>('/categories/', data),
  update: (id: number, data: Partial<CategoryPayload>) =>
    client.patch<Category>(`/categories/${id}/`, data),
  remove: (id: number) => client.delete(`/categories/${id}/`),
};
