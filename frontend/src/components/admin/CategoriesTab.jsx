import React, { useState } from 'react';
import { Award, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { api } from '../../api';
import CircularLoader from '../CircularLoader';

function stripTypeSuffix(name) {
  return String(name || '')
    .replace(/\s*\((old|new)\)\s*$/i, '')
    .trim();
}

export default function CategoriesTab({ categories, onRefresh, onToast }) {
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('new'); // 'new' | 'old'
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [editingType, setEditingType] = useState('new');
  const [renamingId, setRenamingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const isBusy = creating || renamingId !== null || deletingId !== null;

  async function handleAdd(e) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    try {
      const created = await api.createCategory(trimmed, newType);
      setNewName('');
      await onRefresh();
      onToast(`Category "${created.name}" saved to database`);
    } catch (err) {
      onToast(err.message || 'Failed to add category', 'error');
    } finally {
      setCreating(false);
    }
  }

  function startRename(cat) {
    setEditingId(cat.id);
    setEditingName(stripTypeSuffix(cat.name));
    setEditingType(cat.category_type || 'new');
  }

  async function handleRenameSubmit(id) {
    const trimmed = editingName.trim();
    if (!trimmed || renamingId !== null) return;
    setRenamingId(id);
    try {
      const updated = await api.renameCategory(id, trimmed, editingType);
      setEditingId(null);
      await onRefresh();
      onToast(`Category updated to "${updated.name}"`);
    } catch (err) {
      onToast(err.message || 'Failed to rename category', 'error');
    } finally {
      setRenamingId(null);
    }
  }

  async function handleQuickTypeToggle(cat, nextType) {
    if (isBusy || cat.category_type === nextType) return;
    setRenamingId(cat.id);
    try {
      const updated = await api.renameCategory(cat.id, stripTypeSuffix(cat.name), nextType);
      await onRefresh();
      onToast(`Category switched to "${updated.name}"`);
    } catch (err) {
      onToast(err.message || 'Failed to update category type', 'error');
    } finally {
      setRenamingId(null);
    }
  }

  async function handleDelete(cat) {
    if (deletingId !== null) return;
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setDeletingId(cat.id);
    try {
      await api.deleteCategory(cat.id);
      await onRefresh();
      onToast(`Category "${cat.name}" removed from database`);
    } catch (err) {
      onToast(err.message || 'Failed to delete category', 'error');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Create Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7">
        <div className="flex items-center gap-2.5 mb-2">
          <Award className="w-5 h-5 text-[#eab308]" />
          <h2 className="text-lg font-bold text-[#0f172a]">Manage Custom Categories</h2>
        </div>
        <p className="text-xs text-slate-500 mb-5">
          Create, rename, or remove categories with <strong>Old</strong> or <strong>New</strong>{' '}
          designation (e.g., Category 1 (Old) or Category 1 (New)). Changes are persisted in
          MongoDB and renaming cascades automatically to all students and question papers.
        </p>

        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newName}
            disabled={creating}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category name (e.g., Category 1, Level 1)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          />

          {/* Old / New Toggle */}
          <div className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1 shrink-0">
            <button
              type="button"
              disabled={creating}
              onClick={() => setNewType('old')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                newType === 'old'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Old
            </button>
            <button
              type="button"
              disabled={creating}
              onClick={() => setNewType('new')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                newType === 'new'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              New
            </button>
          </div>

          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-60 text-[#facc15] text-sm font-semibold shadow-sm transition shrink-0 min-w-[148px]"
          >
            {creating ? (
              <>
                <CircularLoader size="sm" className="text-[#facc15]" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Active Categories Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0f172a]">
            Active Categories ({categories.length})
          </h3>
          {isBusy && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <CircularLoader size="xs" className="text-[#0f1c36]" />
              <span>Syncing with database...</span>
            </span>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">
            No categories created yet. Add one above to get started.
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {categories.map((cat) => {
              const isRenaming = renamingId === cat.id;
              const isDeleting = deletingId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="px-4 py-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-slate-50 hover:border-slate-300/80 flex flex-wrap items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                    {editingId === cat.id ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          value={editingName}
                          disabled={isRenaming}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameSubmit(cat.id);
                            if (e.key === 'Escape' && !isRenaming) setEditingId(null);
                          }}
                          autoFocus
                          className="px-3 py-1.5 rounded-lg border border-[#0f1c36] text-sm font-medium disabled:bg-slate-50 focus:outline-none"
                        />
                        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
                          <button
                            type="button"
                            disabled={isRenaming}
                            onClick={() => setEditingType('old')}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                              editingType === 'old'
                                ? 'bg-amber-500 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Old
                          </button>
                          <button
                            type="button"
                            disabled={isRenaming}
                            onClick={() => setEditingType('new')}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                              editingType === 'new'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            New
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={isRenaming || !editingName.trim()}
                          onClick={() => handleRenameSubmit(cat.id)}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 min-w-[30px] min-h-[30px]"
                          title="Save"
                        >
                          {isRenaming ? (
                            <CircularLoader size="xs" className="text-white" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isRenaming}
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 border border-amber-200/70 text-[#854d0e] text-xs font-bold">
                          {cat.name}
                        </span>
                        {cat.category_type && (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                              cat.category_type === 'old'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {cat.category_type}
                          </span>
                        )}
                        <span className="text-xs text-slate-500">
                          {cat.student_count} students • {cat.paper_count} papers
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Quick Old / New Switcher */}
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickTypeToggle(cat, 'old')}
                        className={`px-2 py-1 rounded-md text-[11px] font-bold transition disabled:opacity-50 ${
                          cat.category_type === 'old'
                            ? 'bg-amber-500 text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title="Set as Old"
                      >
                        Old
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickTypeToggle(cat, 'new')}
                        className={`px-2 py-1 rounded-md text-[11px] font-bold transition disabled:opacity-50 ${
                          cat.category_type === 'new'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title="Set as New"
                      >
                        New
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startRename(cat)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 text-xs font-semibold transition"
                    >
                      {isRenaming ? (
                        <CircularLoader size="xs" className="text-blue-700" />
                      ) : (
                        <Pencil className="w-3.5 h-3.5" />
                      )}
                      <span>{isRenaming ? 'Saving...' : 'Rename'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(cat)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-600 text-xs font-semibold transition"
                    >
                      {isDeleting ? (
                        <CircularLoader size="xs" className="text-red-600" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
