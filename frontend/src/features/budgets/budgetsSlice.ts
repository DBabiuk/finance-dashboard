import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { budgetsApi } from '@/api/budgets';
import { extractApiError } from '@/utils/apiError';
import type { Budget, BudgetPayload, BudgetProgress } from '@/types/budget';

interface BudgetsState {
  items: Budget[];
  progress: BudgetProgress[];
  isLoading: boolean;
  isProgressLoading: boolean;
  error: string | null;
}

const initialState: BudgetsState = {
  items: [],
  progress: [],
  isLoading: false,
  isProgressLoading: false,
  error: null,
};

export const fetchBudgets = createAsyncThunk(
  'budgets/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await budgetsApi.list();
      return data.results;
    } catch {
      return rejectWithValue('Failed to load budgets');
    }
  },
);

export const fetchBudgetProgress = createAsyncThunk(
  'budgets/fetchProgress',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await budgetsApi.progress();
      return data;
    } catch {
      return rejectWithValue('Failed to load budget progress');
    }
  },
);

export const createBudget = createAsyncThunk(
  'budgets/create',
  async (payload: BudgetPayload, { rejectWithValue }) => {
    try {
      const { data } = await budgetsApi.create(payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create budget'));
    }
  },
);

export const updateBudget = createAsyncThunk(
  'budgets/update',
  async (
    { id, payload }: { id: number; payload: Partial<BudgetPayload> },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await budgetsApi.update(id, payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update budget'));
    }
  },
);

export const deleteBudget = createAsyncThunk(
  'budgets/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await budgetsApi.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to delete budget'));
    }
  },
);

const budgetsSlice = createSlice({
  name: 'budgets',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBudgets.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchBudgets.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchBudgets.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchBudgetProgress.pending, (state) => { state.isProgressLoading = true; })
      .addCase(fetchBudgetProgress.fulfilled, (state, action) => {
        state.isProgressLoading = false;
        state.progress = action.payload;
      })
      .addCase(fetchBudgetProgress.rejected, (state, action) => {
        state.isProgressLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createBudget.pending, (state) => { state.error = null; })
      .addCase(createBudget.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(createBudget.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(updateBudget.pending, (state) => { state.error = null; })
      .addCase(updateBudget.fulfilled, (state, action) => {
        const idx = state.items.findIndex((b) => b.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateBudget.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(deleteBudget.fulfilled, (state, action) => {
        state.items = state.items.filter((b) => b.id !== action.payload);
        state.progress = state.progress.filter((b) => b.id !== action.payload);
      })
      .addCase(deleteBudget.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export default budgetsSlice.reducer;
