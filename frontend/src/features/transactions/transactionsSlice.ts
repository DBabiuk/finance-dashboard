import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { transactionsApi } from '@/api/transactions';
import { extractApiError } from '@/utils/apiError';
import type { Transaction, TransactionFilters, TransactionPayload } from '@/types/transaction';

interface TransactionsState {
  items: Transaction[];
  count: number;
  isLoading: boolean;
  error: string | null;
  filters: TransactionFilters;
}

const defaultFilters: TransactionFilters = {
  type: '',
  account: '',
  category: '',
  date_from: '',
  date_to: '',
  page: 1,
};

const initialState: TransactionsState = {
  items: [],
  count: 0,
  isLoading: false,
  error: null,
  filters: defaultFilters,
};

export const fetchTransactions = createAsyncThunk(
  'transactions/fetchAll',
  async (filters: Partial<TransactionFilters>, { rejectWithValue }) => {
    try {
      const { data } = await transactionsApi.list(filters);
      return data;
    } catch {
      return rejectWithValue('Failed to load transactions');
    }
  },
);

export const createTransaction = createAsyncThunk(
  'transactions/create',
  async (payload: TransactionPayload, { rejectWithValue }) => {
    try {
      const { data } = await transactionsApi.create(payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create transaction'));
    }
  },
);

export const updateTransaction = createAsyncThunk(
  'transactions/update',
  async (
    { id, payload }: { id: number; payload: Partial<TransactionPayload> },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await transactionsApi.update(id, payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update transaction'));
    }
  },
);

export const deleteTransaction = createAsyncThunk(
  'transactions/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await transactionsApi.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to delete transaction'));
    }
  },
);

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<TransactionFilters>>) {
      state.filters = { ...state.filters, ...action.payload, page: 1 };
    },
    setPage(state, action: PayloadAction<number>) {
      state.filters.page = action.payload;
    },
    resetFilters(state) {
      state.filters = defaultFilters;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.results;
        state.count = action.payload.count;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createTransaction.pending, (state) => { state.error = null; })
      .addCase(createTransaction.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.count += 1;
      })
      .addCase(createTransaction.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(updateTransaction.pending, (state) => { state.error = null; })
      .addCase(updateTransaction.fulfilled, (state, action) => {
        const idx = state.items.findIndex((t) => t.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateTransaction.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
        state.count -= 1;
      })
      .addCase(deleteTransaction.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { setFilters, setPage, resetFilters } = transactionsSlice.actions;
export default transactionsSlice.reducer;
