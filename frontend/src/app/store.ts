import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/features/auth/authSlice';
import accountsReducer from '@/features/accounts/accountsSlice';
import categoriesReducer from '@/features/categories/categoriesSlice';
import transactionsReducer from '@/features/transactions/transactionsSlice';
import budgetsReducer from '@/features/budgets/budgetsSlice';
import analyticsReducer from '@/features/analytics/analyticsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    accounts: accountsReducer,
    categories: categoriesReducer,
    transactions: transactionsReducer,
    budgets: budgetsReducer,
    analytics: analyticsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
