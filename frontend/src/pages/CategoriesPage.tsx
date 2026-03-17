import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  selectRootCategories,
  selectChildCategories,
} from '@/features/categories/categoriesSlice';
import Modal from '@/components/Modal';
import type { Category, CategoryPayload, CategoryType } from '@/types/category';
import type { RootState } from '@/app/store';

const COLORS = ['#6366f1','#22c55e','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#ec4899','#06b6d4','#f97316','#16a34a'];

const emptyForm = (type: CategoryType, parentId: number | null = null): CategoryPayload => ({
  name: '',
  type,
  parent: parentId,
  icon: '',
  color: '#6366f1',
});

interface CategoryRowProps {
  category: Category;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
  onAddChild: (parentId: number, type: CategoryType) => void;
  depth?: number;
}

function CategoryRow({ category, onEdit, onDelete, onAddChild, depth = 0 }: CategoryRowProps) {
  const children = useAppSelector((s: RootState) => selectChildCategories(s, category.id));

  return (
    <>
      <div className="category-row" style={{ paddingLeft: `${1 + depth * 1.5}rem` }}>
        <div className="category-row-left">
          {category.icon && <span className="category-icon">{category.icon}</span>}
          <span
            className="category-dot"
            style={{ background: category.color }}
          />
          <span className="category-name">{category.name}</span>
          {category.is_default && <span className="badge-default">default</span>}
          {category.children_count > 0 && (
            <span className="badge-count">{category.children_count}</span>
          )}
        </div>
        <div className="category-row-actions">
          {!category.is_default && (
            <>
              <button className="btn-ghost btn-xs" onClick={() => onEdit(category)}>Edit</button>
              <button className="btn-danger-ghost btn-xs" onClick={() => onDelete(category)}>Delete</button>
            </>
          )}
          {depth === 0 && (
            <button
              className="btn-ghost btn-xs"
              onClick={() => onAddChild(category.id, category.type)}
            >
              + Sub
            </button>
          )}
        </div>
      </div>
      {children.map((child) => (
        <CategoryRow
          key={child.id}
          category={child}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddChild={onAddChild}
          depth={depth + 1}
        />
      ))}
    </>
  );
}

interface PanelProps {
  type: CategoryType;
  label: string;
  onAdd: (type: CategoryType) => void;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
  onAddChild: (parentId: number, type: CategoryType) => void;
}

function CategoryPanel({ type, label, onAdd, onEdit, onDelete, onAddChild }: PanelProps) {
  const roots = useAppSelector((s: RootState) => selectRootCategories(s, type));

  return (
    <div className="category-panel">
      <div className="category-panel-header">
        <h2>{label}</h2>
        <button className="btn-ghost" style={{ fontSize: '0.82rem' }} onClick={() => onAdd(type)}>
          + Add
        </button>
      </div>
      <div className="category-list">
        {roots.length === 0 && (
          <p className="empty-text">No {label.toLowerCase()} categories yet.</p>
        )}
        {roots.map((cat) => (
          <CategoryRow
            key={cat.id}
            category={cat}
            onEdit={onEdit}
            onDelete={onDelete}
            onAddChild={onAddChild}
          />
        ))}
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((s) => s.categories);
  const allCategories = useAppSelector((s) => s.categories.items);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryPayload>(emptyForm('expense'));
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const openCreate = (type: CategoryType, parentId: number | null = null) => {
    setEditing(null);
    setForm(emptyForm(type, parentId));
    setShowModal(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({
      name: category.name,
      type: category.type,
      parent: category.parent,
      icon: category.icon,
      color: category.color,
    });
    setShowModal(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val = e.target.name === 'parent'
      ? (e.target.value ? parseInt(e.target.value) : null)
      : e.target.value;
    setForm((prev) => ({ ...prev, [e.target.name]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await dispatch(updateCategory({ id: editing.id, payload: form })).unwrap();
      } else {
        await dispatch(createCategory(form)).unwrap();
      }
      setShowModal(false);
    } catch { /* error shown in modal via state.error */ }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await dispatch(deleteCategory(confirmDelete.id));
    setConfirmDelete(null);
  };

  // Root categories for parent dropdown (same type, no parent)
  const rootOptions = allCategories.filter(
    (c) => c.type === form.type && c.parent === null && c.id !== editing?.id,
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Categories</h1>
          <p className="page-subtitle">Organise your income and expense categories</p>
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}
      {isLoading && <div className="loading">Loading categories...</div>}

      {!isLoading && (
        <div className="categories-grid">
          <CategoryPanel
            type="income"
            label="Income"
            onAdd={openCreate}
            onEdit={openEdit}
            onDelete={setConfirmDelete}
            onAddChild={(parentId, type) => openCreate(type, parentId)}
          />
          <CategoryPanel
            type="expense"
            label="Expense"
            onAdd={openCreate}
            onEdit={openEdit}
            onDelete={setConfirmDelete}
            onAddChild={(parentId, type) => openCreate(type, parentId)}
          />
        </div>
      )}

      {/* Create / Edit modal */}
      {showModal && (
        <Modal
          title={editing ? 'Edit Category' : 'New Category'}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit}>
            {error && <div className="auth-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <div className="field">
              <label>Type</label>
              <select name="type" value={form.type} onChange={handleChange} disabled={!!editing}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="cat-name">Name</label>
              <input
                id="cat-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Category name"
                required
              />
            </div>
            <div className="field">
              <label>Parent (optional)</label>
              <select name="parent" value={form.parent ?? ''} onChange={handleChange}>
                <option value="">— none (top level) —</option>
                {rootOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="cat-icon">Icon (emoji)</label>
              <input
                id="cat-icon"
                name="icon"
                value={form.icon}
                onChange={handleChange}
                placeholder="e.g. 🍕"
                maxLength={4}
              />
            </div>
            <div className="field">
              <label>Color</label>
              <div className="color-picker">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-dot ${form.color === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setForm((prev) => ({ ...prev, color: c }))}
                  />
                ))}
              </div>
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

      {/* Delete confirmation */}
      {confirmDelete && (
        <Modal title="Delete Category" onClose={() => setConfirmDelete(null)}>
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            Delete <strong>{confirmDelete.name}</strong>?
            {confirmDelete.children_count > 0 && (
              <span> This will also delete {confirmDelete.children_count} subcategories.</span>
            )}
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
