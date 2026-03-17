import { createAsyncThunk, createSlice, createSelector } from '@reduxjs/toolkit';
import { categoriesApi } from '@/api/categories';
import { extractApiError } from '@/utils/apiError';
import type { Category, CategoryPayload } from '@/types/category';
import type { RootState } from '@/app/store';

interface CategoriesState {
  items: Category[];
  isLoading: boolean;
  error: string | null;
}

const initialState: CategoriesState = {
  items: [],
  isLoading: false,
  error: null,
};

export const fetchCategories = createAsyncThunk(
  'categories/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await categoriesApi.list();
      return data;
    } catch {
      return rejectWithValue('Failed to load categories');
    }
  },
);

export const createCategory = createAsyncThunk(
  'categories/create',
  async (payload: CategoryPayload, { rejectWithValue }) => {
    try {
      const { data } = await categoriesApi.create(payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create category'));
    }
  },
);

export const updateCategory = createAsyncThunk(
  'categories/update',
  async (
    { id, payload }: { id: number; payload: Partial<CategoryPayload> },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await categoriesApi.update(id, payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update category'));
    }
  },
);

export const deleteCategory = createAsyncThunk(
  'categories/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await categoriesApi.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to delete category'));
    }
  },
);

const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createCategory.pending, (state) => { state.error = null; })
      .addCase(createCategory.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(createCategory.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(updateCategory.pending, (state) => { state.error = null; })
      .addCase(updateCategory.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateCategory.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteCategory.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export default categoriesSlice.reducer;

// Selectors
const selectAllCategories = (state: RootState) => state.categories.items;

export const selectCategoriesByType = createSelector(
  [selectAllCategories, (_: RootState, type: 'income' | 'expense') => type],
  (items, type) => items.filter((c) => c.type === type),
);

export const selectRootCategories = createSelector(
  [selectAllCategories, (_: RootState, type: 'income' | 'expense') => type],
  (items, type) => items.filter((c) => c.type === type && c.parent === null),
);

export const selectChildCategories = createSelector(
  [selectAllCategories, (_: RootState, parentId: number) => parentId],
  (items, parentId) => items.filter((c) => c.parent === parentId),
);
