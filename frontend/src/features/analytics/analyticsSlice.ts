import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { analyticsApi } from '@/api/analytics';
import type {
  AnalyticsFilters,
  CategoryData,
  MonthlyData,
  NetWorthData,
  SummaryData,
} from '@/types/analytics';

interface AnalyticsState {
  filters: AnalyticsFilters;
  summary: SummaryData | null;
  byCategory: CategoryData[];
  monthly: MonthlyData[];
  netWorth: NetWorthData[];
  isLoading: boolean;
  error: string | null;
}

const thisMonth = () => {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const to = now.toISOString().slice(0, 10);
  return { from, to };
};

const { from, to } = thisMonth();

const initialState: AnalyticsState = {
  filters: { date_from: from, date_to: to },
  summary: null,
  byCategory: [],
  monthly: [],
  netWorth: [],
  isLoading: false,
  error: null,
};

// Fetch all dashboard data in parallel
export const fetchDashboard = createAsyncThunk(
  'analytics/fetchDashboard',
  async (filters: AnalyticsFilters, { rejectWithValue }) => {
    try {
      const [summary, byCategory, monthly, netWorth] = await Promise.all([
        analyticsApi.summary(filters),
        analyticsApi.byCategory(filters),
        analyticsApi.monthly(filters),
        analyticsApi.netWorth(),
      ]);
      return {
        summary: summary.data,
        byCategory: byCategory.data,
        monthly: monthly.data,
        netWorth: netWorth.data,
      };
    } catch {
      return rejectWithValue('Failed to load dashboard data');
    }
  },
);

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<AnalyticsFilters>>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    setPreset(
      _state,
      action: PayloadAction<'this_month' | 'last_month' | 'last_3_months' | 'this_year'>,
    ) {
      const now = new Date();
      const preset = action.payload;
      let from: string, to: string;

      if (preset === 'this_month') {
        from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
        to = now.toISOString().slice(0, 10);
      } else if (preset === 'last_month') {
        const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        from = d.toISOString().slice(0, 10);
        to = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().slice(0, 10);
      } else if (preset === 'last_3_months') {
        from = new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().slice(0, 10);
        to = now.toISOString().slice(0, 10);
      } else {
        from = new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10);
        to = now.toISOString().slice(0, 10);
      }

      return { ..._state, filters: { date_from: from, date_to: to } };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.summary = action.payload.summary;
        state.byCategory = action.payload.byCategory;
        state.monthly = action.payload.monthly;
        state.netWorth = action.payload.netWorth;
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setFilters, setPreset } = analyticsSlice.actions;
export default analyticsSlice.reducer;
