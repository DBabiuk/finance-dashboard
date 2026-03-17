import transactionsReducer, {
  setFilters,
  setPage,
  resetFilters,
  fetchTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../transactionsSlice';
import type { Transaction } from '@/types/transaction';

const makeTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 1,
  account: 1,
  account_name: 'Test Account',
  account_currency: 'USD',
  category: 1,
  category_name: 'Food',
  category_color: '#f59e0b',
  category_icon: '🍽️',
  amount: '50.00',
  type: 'expense',
  date: '2024-01-15',
  note: '',
  is_recurring: false,
  transfer_pair: null,
  created_at: '2024-01-15T10:00:00Z',
  updated_at: '2024-01-15T10:00:00Z',
  ...overrides,
});

const defaultFilters = {
  type: '',
  account: '',
  category: '',
  date_from: '',
  date_to: '',
  page: 1,
};

const initialState = {
  items: [],
  count: 0,
  isLoading: false,
  error: null,
  filters: defaultFilters,
};

describe('transactionsSlice — filters', () => {
  it('setFilters updates filter fields and resets page to 1', () => {
    const withPage3 = { ...initialState, filters: { ...defaultFilters, page: 3 } };
    const state = transactionsReducer(withPage3, setFilters({ type: 'expense' }));
    expect(state.filters.type).toBe('expense');
    expect(state.filters.page).toBe(1);
  });

  it('setFilters merges with existing filters', () => {
    const withType = { ...initialState, filters: { ...defaultFilters, type: 'income' } };
    const state = transactionsReducer(
      withType,
      setFilters({ date_from: '2024-01-01' }),
    );
    expect(state.filters.type).toBe('income');
    expect(state.filters.date_from).toBe('2024-01-01');
  });

  it('setPage updates page without resetting other filters', () => {
    const withFilters = {
      ...initialState,
      filters: { ...defaultFilters, type: 'expense', page: 1 },
    };
    const state = transactionsReducer(withFilters, setPage(4));
    expect(state.filters.page).toBe(4);
    expect(state.filters.type).toBe('expense');
  });

  it('resetFilters returns to default state', () => {
    const dirty = {
      ...initialState,
      filters: {
        type: 'income',
        account: '5',
        category: '3',
        date_from: '2024-01-01',
        date_to: '2024-01-31',
        page: 7,
      },
    };
    const state = transactionsReducer(dirty, resetFilters());
    expect(state.filters).toEqual(defaultFilters);
  });
});

describe('transactionsSlice — async thunks', () => {
  it('fetchTransactions.pending sets isLoading=true', () => {
    const state = transactionsReducer(initialState, { type: fetchTransactions.pending.type });
    expect(state.isLoading).toBe(true);
    expect(state.error).toBeNull();
  });

  it('fetchTransactions.fulfilled sets items and count', () => {
    const payload = { results: [makeTransaction()], count: 1, next: null, previous: null };
    const state = transactionsReducer(initialState, {
      type: fetchTransactions.fulfilled.type,
      payload,
    });
    expect(state.isLoading).toBe(false);
    expect(state.items).toHaveLength(1);
    expect(state.count).toBe(1);
  });

  it('fetchTransactions.rejected sets error', () => {
    const state = transactionsReducer(initialState, {
      type: fetchTransactions.rejected.type,
      payload: 'Failed to load transactions',
    });
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe('Failed to load transactions');
  });

  it('createTransaction.fulfilled prepends item and increments count', () => {
    const existing = { ...initialState, items: [makeTransaction({ id: 2 })], count: 1 };
    const newTx = makeTransaction({ id: 3, amount: '100.00' });
    const state = transactionsReducer(existing, {
      type: createTransaction.fulfilled.type,
      payload: newTx,
    });
    expect(state.items[0].id).toBe(3);
    expect(state.count).toBe(2);
  });

  it('updateTransaction.fulfilled replaces item in place', () => {
    const original = makeTransaction({ id: 1, note: 'old note' });
    const updated = makeTransaction({ id: 1, note: 'new note' });
    const withItem = { ...initialState, items: [original], count: 1 };
    const state = transactionsReducer(withItem, {
      type: updateTransaction.fulfilled.type,
      payload: updated,
    });
    expect(state.items[0].note).toBe('new note');
    expect(state.items).toHaveLength(1);
  });

  it('deleteTransaction.fulfilled removes item and decrements count', () => {
    const tx1 = makeTransaction({ id: 1 });
    const tx2 = makeTransaction({ id: 2 });
    const withItems = { ...initialState, items: [tx1, tx2], count: 2 };
    const state = transactionsReducer(withItems, {
      type: deleteTransaction.fulfilled.type,
      payload: 1,
    });
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(2);
    expect(state.count).toBe(1);
  });
});
