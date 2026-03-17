import { useEffect, useState, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  fetchTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  setFilters,
  setPage,
  resetFilters,
} from '@/features/transactions/transactionsSlice';
import { fetchAccounts } from '@/features/accounts/accountsSlice';
import { fetchCategories } from '@/features/categories/categoriesSlice';
import Modal from '@/components/Modal';
import type { Transaction, TransactionPayload, TransactionType } from '@/types/transaction';

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<TransactionType, string> = {
  income: 'Income',
  expense: 'Expense',
  transfer: 'Transfer',
};

const TYPE_COLORS: Record<TransactionType, string> = {
  income: 'var(--success)',
  expense: 'var(--danger)',
  transfer: 'var(--accent)',
};

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = (): TransactionPayload => ({
  account: 0,
  category: null,
  amount: '',
  type: 'expense',
  date: today(),
  note: '',
  is_recurring: false,
  transfer_to_account: null,
});

export default function TransactionsPage() {
  const dispatch = useAppDispatch();
  const { items, count, isLoading, error, filters } = useAppSelector((s) => s.transactions);
  const accounts = useAppSelector((s) => s.accounts.items);
  const categories = useAppSelector((s) => s.categories.items);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState<TransactionPayload>(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState<Transaction | null>(null);

  const totalPages = Math.ceil(count / PAGE_SIZE);

  const load = useCallback(() => {
    dispatch(fetchTransactions(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    dispatch(fetchAccounts());
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  // Set first account as default when accounts load
  useEffect(() => {
    if (accounts.length > 0 && form.account === 0) {
      setForm((prev) => ({ ...prev, account: accounts[0].id }));
    }
  }, [accounts, form.account]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm(), account: accounts[0]?.id ?? 0 });
    setShowModal(true);
  };

  const openEdit = (t: Transaction) => {
    setEditing(t);
    setForm({
      account: t.account,
      category: t.category,
      amount: Math.abs(parseFloat(t.amount)).toString(),
      type: t.type,
      date: t.date,
      note: t.note,
      is_recurring: t.is_recurring,
      transfer_to_account: null,
    });
    setShowModal(true);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    const val =
      type === 'checkbox'
        ? (e.target as HTMLInputElement).checked
        : name === 'account' || name === 'transfer_to_account' || name === 'category'
          ? value === '' ? null : parseInt(value)
          : value;
    setForm((prev) => ({ ...prev, [name]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await dispatch(updateTransaction({ id: editing.id, payload: form }));
    } else {
      await dispatch(createTransaction(form));
    }
    setShowModal(false);
    load();
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await dispatch(deleteTransaction(confirmDelete.id));
    setConfirmDelete(null);
  };

  // Categories filtered by current form type
  const filteredCategories = categories.filter(
    (c) => c.type === (form.type as string),
  );

  const formatAmount = (t: Transaction) => {
    const num = parseFloat(t.amount);
    const abs = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2 });
    const sign = t.type === 'income' || (t.type === 'transfer' && num > 0) ? '+' : '−';
    return `${sign}${abs}`;
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p className="page-subtitle">{count} total transactions</p>
        </div>
        <button className="btn-primary" style={{ width: 'auto' }} onClick={openCreate}>
          + Add
        </button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <select
          value={filters.type}
          onChange={(e) => dispatch(setFilters({ type: e.target.value }))}
        >
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
          <option value="transfer">Transfer</option>
        </select>

        <select
          value={filters.account}
          onChange={(e) => dispatch(setFilters({ account: e.target.value }))}
        >
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        <select
          value={filters.category}
          onChange={(e) => dispatch(setFilters({ category: e.target.value }))}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={filters.date_from}
          onChange={(e) => dispatch(setFilters({ date_from: e.target.value }))}
          placeholder="From"
        />
        <input
          type="date"
          value={filters.date_to}
          onChange={(e) => dispatch(setFilters({ date_to: e.target.value }))}
          placeholder="To"
        />

        <button className="btn-ghost" onClick={() => dispatch(resetFilters())}>
          Reset
        </button>
      </div>

      {error && <div className="auth-error">{error}</div>}

      {/* Transaction list */}
      <div className="tx-list">
        {isLoading && <div className="loading">Loading...</div>}

        {!isLoading && items.length === 0 && (
          <div className="empty-state">
            <p>No transactions found.</p>
            <button className="btn-primary" style={{ width: 'auto' }} onClick={openCreate}>
              Add your first transaction
            </button>
          </div>
        )}

        {items.map((tx) => (
          <div key={tx.id} className="tx-row">
            <div className="tx-row-left">
              <div
                className="tx-category-icon"
                style={{ background: tx.category_color ? `${tx.category_color}22` : 'var(--bg-input)' }}
              >
                <span>{tx.category_icon ?? (tx.type === 'transfer' ? '↔' : '•')}</span>
              </div>
              <div className="tx-info">
                <span className="tx-category">
                  {tx.category_name ?? TYPE_LABELS[tx.type]}
                </span>
                <span className="tx-meta">
                  {tx.account_name}
                  {tx.note && ` · ${tx.note}`}
                  {tx.is_recurring && ' · 🔄'}
                </span>
              </div>
            </div>

            <div className="tx-row-right">
              <div className="tx-amount" style={{ color: TYPE_COLORS[tx.type] }}>
                {formatAmount(tx)} {tx.account_currency}
              </div>
              <div className="tx-date">{tx.date}</div>
              <div className="tx-actions">
                {tx.type !== 'transfer' && (
                  <button className="btn-ghost btn-xs" onClick={() => openEdit(tx)}>Edit</button>
                )}
                <button className="btn-danger-ghost btn-xs" onClick={() => setConfirmDelete(tx)}>
                  Del
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn-ghost"
            disabled={filters.page <= 1}
            onClick={() => dispatch(setPage(filters.page - 1))}
          >
            ← Prev
          </button>
          <span className="pagination-info">
            Page {filters.page} of {totalPages}
          </span>
          <button
            className="btn-ghost"
            disabled={filters.page >= totalPages}
            onClick={() => dispatch(setPage(filters.page + 1))}
          >
            Next →
          </button>
        </div>
      )}

      {/* Create / Edit modal */}
      {showModal && (
        <Modal
          title={editing ? 'Edit Transaction' : 'New Transaction'}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Type</label>
              <div className="type-tabs">
                {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`type-tab ${form.type === t ? 'active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, type: t, category: null }))}
                  >
                    {TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Account</label>
                <select name="account" value={form.account} onChange={handleChange} required>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              {form.type === 'transfer' && (
                <div className="field">
                  <label>To Account</label>
                  <select
                    name="transfer_to_account"
                    value={form.transfer_to_account ?? ''}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select account</option>
                    {accounts
                      .filter((a) => a.id !== form.account)
                      .map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {form.type !== 'transfer' && (
              <div className="field">
                <label>Category</label>
                <select name="category" value={form.category ?? ''} onChange={handleChange}>
                  <option value="">— no category —</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-row">
              <div className="field">
                <label>Amount</label>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.amount}
                  onChange={handleChange}
                  required
                  placeholder="0.00"
                />
              </div>
              <div className="field">
                <label>Date</label>
                <input
                  name="date"
                  type="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>Note (optional)</label>
              <input
                name="note"
                type="text"
                value={form.note}
                onChange={handleChange}
                placeholder="What was this for?"
              />
            </div>

            <div className="field field-checkbox">
              <label>
                <input
                  name="is_recurring"
                  type="checkbox"
                  checked={form.is_recurring}
                  onChange={handleChange}
                />
                Recurring transaction
              </label>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                {editing ? 'Save' : 'Add'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <Modal title="Delete Transaction" onClose={() => setConfirmDelete(null)}>
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            Delete this {confirmDelete.type} of{' '}
            <strong>{Math.abs(parseFloat(confirmDelete.amount)).toFixed(2)}</strong>?
          </p>
          <div className="modal-actions">
            <button className="btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
