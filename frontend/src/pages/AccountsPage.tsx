import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  fetchAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
} from '@/features/accounts/accountsSlice';
import Modal from '@/components/Modal';
import type { Account, AccountPayload, Currency } from '@/types/account';

const CURRENCIES: Currency[] = ['USD', 'EUR', 'RUB', 'GBP'];

const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: '$', EUR: '€', RUB: '₽', GBP: '£',
};

const emptyForm = (): AccountPayload => ({
  name: '',
  currency: 'USD',
  initial_balance: '0',
});

export default function AccountsPage() {
  const dispatch = useAppDispatch();
  const { items, isLoading, error } = useAppSelector((s) => s.accounts);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState<AccountPayload>(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState<Account | null>(null);

  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEdit = (account: Account) => {
    setEditing(account);
    setForm({
      name: account.name,
      currency: account.currency,
      initial_balance: account.initial_balance,
    });
    setShowModal(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await dispatch(updateAccount({ id: editing.id, payload: form })).unwrap();
      } else {
        await dispatch(createAccount(form)).unwrap();
      }
      setShowModal(false);
    } catch { /* error shown in modal via state.error */ }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await dispatch(deleteAccount(confirmDelete.id));
    setConfirmDelete(null);
  };

  const totalByAccount = items.reduce<Record<string, number>>((acc, a) => {
    acc[a.currency] = (acc[a.currency] ?? 0) + parseFloat(a.balance);
    return acc;
  }, {});

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Accounts</h1>
          <p className="page-subtitle">Manage your bank accounts and wallets</p>
        </div>
        <button className="btn-primary" style={{ width: 'auto' }} onClick={openCreate}>
          + Add Account
        </button>
      </div>

      {/* Summary row */}
      {items.length > 0 && (
        <div className="summary-row">
          {Object.entries(totalByAccount).map(([currency, total]) => (
            <div key={currency} className="summary-chip">
              <span className="summary-label">Total {currency}</span>
              <span className="summary-value">
                {CURRENCY_SYMBOL[currency as Currency]}
                {total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      )}

      {error && <div className="auth-error">{error}</div>}

      {isLoading && <div className="loading">Loading accounts...</div>}

      {!isLoading && items.length === 0 && (
        <div className="empty-state">
          <p>No accounts yet.</p>
          <button className="btn-primary" style={{ width: 'auto' }} onClick={openCreate}>
            Add your first account
          </button>
        </div>
      )}

      <div className="card-grid">
        {items.map((account) => (
          <div key={account.id} className="account-card">
            <div className="account-card-top">
              <span className="account-name">{account.name}</span>
              <span className="account-currency-badge">{account.currency}</span>
            </div>
            <div className="account-balance">
              {CURRENCY_SYMBOL[account.currency]}
              {parseFloat(account.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="account-card-footer">
              <span className="account-initial">
                Initial: {CURRENCY_SYMBOL[account.currency]}
                {parseFloat(account.initial_balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
              <div className="account-actions">
                <button className="btn-ghost" onClick={() => openEdit(account)}>Edit</button>
                <button className="btn-danger-ghost" onClick={() => setConfirmDelete(account)}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit modal */}
      {showModal && (
        <Modal title={editing ? 'Edit Account' : 'New Account'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            {error && <div className="auth-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <div className="field">
              <label htmlFor="name">Account name</label>
              <input
                id="name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Tinkoff, Cash"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="currency">Currency</label>
              <select id="currency" name="currency" value={form.currency} onChange={handleChange}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c} {CURRENCY_SYMBOL[c]}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="initial_balance">Current balance</label>
              <input
                id="initial_balance"
                name="initial_balance"
                type="number"
                step="0.01"
                value={form.initial_balance}
                onChange={handleChange}
                required
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                {editing ? 'Save changes' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <Modal title="Delete Account" onClose={() => setConfirmDelete(null)}>
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            Are you sure you want to delete <strong>{confirmDelete.name}</strong>?
            All transactions linked to this account will also be deleted.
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
