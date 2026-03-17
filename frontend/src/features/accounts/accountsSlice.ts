import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { accountsApi } from '@/api/accounts';
import { extractApiError } from '@/utils/apiError';
import type { Account, AccountPayload } from '@/types/account';

interface AccountsState {
  items: Account[];
  isLoading: boolean;
  error: string | null;
}

const initialState: AccountsState = {
  items: [],
  isLoading: false,
  error: null,
};

export const fetchAccounts = createAsyncThunk(
  'accounts/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await accountsApi.list();
      return data.results;
    } catch {
      return rejectWithValue('Failed to load accounts');
    }
  },
);

export const createAccount = createAsyncThunk(
  'accounts/create',
  async (payload: AccountPayload, { rejectWithValue }) => {
    try {
      const { data } = await accountsApi.create(payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create account'));
    }
  },
);

export const updateAccount = createAsyncThunk(
  'accounts/update',
  async (
    { id, payload }: { id: number; payload: Partial<AccountPayload> },
    { rejectWithValue },
  ) => {
    try {
      const { data } = await accountsApi.update(id, payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update account'));
    }
  },
);

export const deleteAccount = createAsyncThunk(
  'accounts/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await accountsApi.remove(id);
      return id;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to delete account'));
    }
  },
);

const accountsSlice = createSlice({
  name: 'accounts',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAccounts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAccounts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchAccounts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createAccount.pending, (state) => { state.error = null; })
      .addCase(createAccount.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(createAccount.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(updateAccount.pending, (state) => { state.error = null; })
      .addCase(updateAccount.fulfilled, (state, action) => {
        const idx = state.items.findIndex((a) => a.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateAccount.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(deleteAccount.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(deleteAccount.fulfilled, (state, action) => {
        state.items = state.items.filter((a) => a.id !== action.payload);
      });
  },
});

export default accountsSlice.reducer;
