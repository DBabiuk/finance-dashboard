import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  fetchBudgets,
  fetchBudgetProgress,
  createBudget,
  updateBudget,
  deleteBudget,
} from '@/features/budgets/budgetsSlice';
import { fetchCategories } from '@/features/categories/categoriesSlice';
import Modal from '@/components/Modal';
import type { Budget, BudgetPayload, BudgetPeriod } from '@/types/budget';

const PERIOD_LABELS: Record<BudgetPeriod, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
};

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = (): BudgetPayload => ({
  category: 0,
  amount_limit: '',
  period: 'monthly',
  start_date: today(),
});

function ProgressBar({ percentage, isOver }: { percentage: number; isOver: boolean }) {
  const color = isOver
    ? 'var(--danger)'
    : percentage >= 90
      ? 'var(--warning)'
      : percentage >= 70
        ? '#f59e0b'
        : 'var(--success)';

  return (
    <div className="progress-track">
      <div
        className="progress-fill"
        style={{ width: `${Math.min(percentage, 100)}%`, background: color }}
      />
    </div>
  );
}

export default function BudgetsPage() {
  const dispatch = useAppDispatch();
  const { progress, isProgressLoading, error } = useAppSelector((s) => s.budgets);
  const { items: budgets } = useAppSelector((s) => s.budgets);
  const categories = useAppSelector((s) =>
    s.categories.items.filter((c) => c.type === 'expense'),
  );

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [form, setForm] = useState<BudgetPayload>(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState<Budget | null>(null);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchBudgets());
    dispatch(fetchBudgetProgress());
  }, [dispatch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm(), category: categories[0]?.id ?? 0 });
    setShowModal(true);
  };

  const openEdit = (budget: Budget) => {
    setEditing(budget);
    setForm({
      category: budget.category,
      amount_limit: budget.amount_limit,
      period: budget.period,
      start_date: budget.start_date,
    });
    setShowModal(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val =
      e.target.name === 'category' ? parseInt(e.target.value) : e.target.value;
    setForm((prev) => ({ ...prev, [e.target.name]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await dispatch(updateBudget({ id: editing.id, payload: form }));
    } else {
      await dispatch(createBudget(form));
    }
    await dispatch(fetchBudgetProgress());
    setShowModal(false);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await dispatch(deleteBudget(confirmDelete.id));
    setConfirmDelete(null);
  };

  const fmt = (val: string) =>
    parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 2 });

  // Total summary
  const totalLimit = progress.reduce((s, b) => s + parseFloat(b.amount_limit), 0);
  const totalSpent = progress.reduce((s, b) => s + parseFloat(b.spent), 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p className="page-subtitle">Track your spending limits per category</p>
        </div>
        <button className="btn-primary" style={{ width: 'auto' }} onClick={openCreate}>
          + Add Budget
        </button>
      </div>

      {/* Summary */}
      {progress.length > 0 && (
        <div className="summary-row" style={{ marginBottom: '1.5rem' }}>
          <div className="summary-chip">
            <span className="summary-label">Total limit</span>
            <span className="summary-value">${fmt(totalLimit.toString())}</span>
          </div>
          <div className="summary-chip">
            <span className="summary-label">Total spent</span>
            <span className="summary-value" style={{ color: totalSpent > totalLimit ? 'var(--danger)' : 'var(--text)' }}>
              ${fmt(totalSpent.toString())}
            </span>
          </div>
          <div className="summary-chip">
            <span className="summary-label">Remaining</span>
            <span className="summary-value" style={{ color: 'var(--success)' }}>
              ${fmt(Math.max(totalLimit - totalSpent, 0).toString())}
            </span>
          </div>
        </div>
      )}

      {error && <div className="auth-error">{error}</div>}
      {isProgressLoading && <div className="loading">Loading budgets...</div>}

      {!isProgressLoading && progress.length === 0 && (
        <div className="empty-state">
          <p>No budgets yet. Set limits to control your spending.</p>
          <button className="btn-primary" style={{ width: 'auto' }} onClick={openCreate}>
            Create first budget
          </button>
        </div>
      )}

      <div className="budget-list">
        {progress.map((b) => {
          const budget = budgets.find((bd) => bd.id === b.id);
          return (
            <div key={b.id} className={`budget-card ${b.is_over ? 'budget-over' : ''}`}>
              <div className="budget-card-header">
                <div className="budget-category">
                  <span
                    className="budget-icon"
                    style={{ background: `${b.category_color}22` }}
                  >
                    {b.category_icon || '📦'}
                  </span>
                  <div>
                    <span className="budget-name">{b.category_name}</span>
                    <span className="budget-period">{PERIOD_LABELS[b.period]}</span>
                  </div>
                </div>
                <div className="budget-actions">
                  {budget && (
                    <button className="btn-ghost btn-xs" onClick={() => openEdit(budget)}>
                      Edit
                    </button>
                  )}
                  {budget && (
                    <button
                      className="btn-danger-ghost btn-xs"
                      onClick={() => setConfirmDelete(budget)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

              <ProgressBar percentage={b.percentage} isOver={b.is_over} />

              <div className="budget-stats">
                <span className="budget-spent">
                  ${fmt(b.spent)} spent
                </span>
                <span className={`budget-pct ${b.is_over ? 'over' : ''}`}>
                  {b.percentage}%
                </span>
                <span className="budget-limit">
                  of ${fmt(b.amount_limit)}
                </span>
              </div>

              {b.is_over && (
                <div className="budget-over-notice">
                  Over by ${fmt((parseFloat(b.spent) - parseFloat(b.amount_limit)).toString())}
                </div>
              )}

              <div className="budget-period-range">
                {b.period_start} → {b.period_end}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit modal */}
      {showModal && (
        <Modal
          title={editing ? 'Edit Budget' : 'New Budget'}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                disabled={!!editing}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Limit amount</label>
                <input
                  name="amount_limit"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.amount_limit}
                  onChange={handleChange}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="field">
                <label>Period</label>
                <select name="period" value={form.period} onChange={handleChange}>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label>Start date</label>
              <input
                name="start_date"
                type="date"
                value={form.start_date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                {editing ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Delete Budget" onClose={() => setConfirmDelete(null)}>
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            Delete budget for <strong>{confirmDelete.category_name}</strong>?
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
