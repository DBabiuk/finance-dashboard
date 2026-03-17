export type CategoryType = 'income' | 'expense';

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  parent: number | null;
  parent_name: string | null;
  icon: string;
  color: string;
  is_default: boolean;
  children_count: number;
}

export interface CategoryPayload {
  name: string;
  type: CategoryType;
  parent: number | null;
  icon: string;
  color: string;
}
