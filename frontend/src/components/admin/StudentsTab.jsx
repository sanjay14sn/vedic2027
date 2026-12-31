import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Eye,
  Pencil,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw
} from 'lucide-react';
import { api } from '../../api';
import CircularLoader from '../CircularLoader';

function StudentModal({ student, categories, onClose, onSaved, onToast }) {
  const isEdit = Boolean(student);
  const [form, setForm] = useState({
    roll_no: student?.roll_no || '',
    name: student?.name || '',
    contact_person: student?.contact_person || '',
    place: student?.place || '',
    category_name: student?.category_name || categories[0]?.name || 'Category A',
    custom_start: student?.custom_start || '',
    custom_end: student?.custom_end || ''
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        await api.updateStudent(student.id, form);
        onToast(`Updated student ${form.name}`);
      } else {
        await api.createStudent(form);
        onToast(`Added student ${form.name}`);
      }
      await onSaved();
      onClose();
    } catch (err) {
      onToast(err.message || 'Failed to save student', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-[540px] p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-extrabold text-[#0f172a]">
            {isEdit ? 'Edit Student' : 'Add Student'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              type="text"
              value={form.roll_no}
              onChange={(e) => setForm((f) => ({ ...f, roll_no: e.target.value }))}
              placeholder="Roll No"
              required
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Student Name"
              required
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
            <input
              type="text"
              value={form.contact_person}
              onChange={(e) => setForm((f) => ({ ...f, contact_person: e.target.value }))}
              placeholder="Contact Person"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
            <input
              type="text"
              value={form.place}
              onChange={(e) => setForm((f) => ({ ...f, place: e.target.value }))}
              placeholder="Place"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Category / Paper
            </label>
            <select
              value={form.category_name}
              onChange={(e) => setForm((f) => ({ ...f, category_name: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Custom Start (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.custom_start}
                onChange={(e) => setForm((f) => ({ ...f, custom_start: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Custom End (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.custom_end}
                onChange={(e) => setForm((f) => ({ ...f, custom_end: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-60 text-[#facc15] text-sm font-semibold shadow-sm transition min-w-[144px]"
            >
              {saving ? (
                <>
                  <CircularLoader size="sm" className="text-[#facc15]" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Student</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function StudentsTab({
  students,
  totalCount,
  categories,
  search,
  categoryFilter,
  loading = false,
  onSearchChange,
  onCategoryFilterChange,
  onRefresh,
  onPreview,
  onToast
}) {
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [modalStudent, setModalStudent] = useState(undefined); // undefined = closed, null = add, obj = edit
  const [selectedIds, setSelectedIds] = useState([]);
  const [importing, setImporting] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingChancesId, setUpdatingChancesId] = useState(null);
  const excelInputRef = useRef(null);

  const totalPages = Math.max(1, Math.ceil(students.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedStudents = students.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const allSelected =
    paginatedStudents.length > 0 &&
    paginatedStudents.every((s) => selectedIds.includes(s.id));

  function toggleSelectAll() {
    const pageIds = paginatedStudents.map((s) => s.id);
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }

  function toggleSelectOne(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleImportExcel(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const res = await api.importStudentsExcel(file);
      await onRefresh();
      onToast(`Imported ${res.imported} new, updated ${res.updated} students`);
    } catch (err) {
      onToast(err.message || 'Excel import failed', 'error');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  }

  async function handleDownloadTemplate() {
    try {
      await api.downloadStudentsTemplate();
    } catch (err) {
      onToast(err.message || 'Failed to download template', 'error');
    }
  }

  async function handleClearAll() {
    if (totalCount === 0 || clearingAll) return;
    if (!window.confirm(`Clear all ${totalCount} students from the database?`)) return;
    setClearingAll(true);
    try {
      await api.clearAllStudents();
      setSelectedIds([]);
      await onRefresh();
      onToast('All students cleared from database');
    } catch (err) {
      onToast(err.message || 'Failed to clear students', 'error');
    } finally {
      setClearingAll(false);
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0 || bulkDeleting) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected student(s)?`)) return;
    setBulkDeleting(true);
    try {
      await api.bulkDeleteStudents(selectedIds);
      const count = selectedIds.length;
      setSelectedIds([]);
      await onRefresh();
      onToast(`Deleted ${count} student(s) from database`);
    } catch (err) {
      onToast(err.message || 'Bulk delete failed', 'error');
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleDeleteOne(student) {
    if (deletingId !== null) return;
    if (!window.confirm(`Delete student ${student.name} (${student.roll_no})?`)) return;
    setDeletingId(student.id);
    try {
      await api.deleteStudent(student.id);
      setSelectedIds((prev) => prev.filter((id) => id !== student.id));
      await onRefresh();
      onToast(`Deleted ${student.name} from database`);
    } catch (err) {
      onToast(err.message || 'Failed to delete student', 'error');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleChances(student, payload) {
    if (updatingChancesId !== null) return;
    setUpdatingChancesId(student.id);
    try {
      const updated = await api.updateStudentChances(student.id, payload);
      await onRefresh();
      if (payload?.action === 'reset_used') {
        onToast(`Reset ${student.name}'s Final Mode used chances to 0`);
      } else {
        const maxLabel = updated.final_max_chances === -1 ? '∞ Unlimited' : updated.final_max_chances;
        onToast(`Saved ${student.name}'s max chances (${maxLabel}) to database`);
      }
    } catch (err) {
      onToast(err.message || 'Failed to update chances', 'error');
    } finally {
      setUpdatingChancesId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#0f172a]">
            Students Database ({students.length} of {totalCount})
          </h2>
          {loading && (
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0f1c36]">
              <CircularLoader size="xs" className="text-[#0f1c36]" />
              <span>Filtering...</span>
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Import Excel, edit categories &amp; time overrides, delete students, or grant up to 5
          chances in Final Mode.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name/roll..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </button>

          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportExcel}
            className="hidden"
          />

          <button
            type="button"
            disabled={importing}
            onClick={() => excelInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition"
          >
            {importing ? (
              <>
                <CircularLoader size="xs" className="text-white" />
                <span>Importing...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setModalStudent(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] text-[#facc15] text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Student
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={bulkDeleting}
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition"
            >
              {bulkDeleting ? (
                <CircularLoader size="xs" className="text-white" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>{bulkDeleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}</span>
            </button>
          )}

          <button
            type="button"
            disabled={clearingAll || totalCount === 0}
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 disabled:opacity-50 border border-red-200/70 text-red-600 text-xs font-semibold transition"
          >
            {clearingAll ? (
              <CircularLoader size="xs" className="text-red-600" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>{clearingAll ? 'Clearing...' : 'Clear All'}</span>
          </button>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden relative">
        {loading && (
          <div className="absolute inset-0 z-20 bg-white/70 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2.5">
            <CircularLoader size="lg" className="text-[#0f1c36]" />
            <span className="text-xs font-semibold text-[#0f1c36]">Loading students...</span>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70">
                <th className="pl-5 pr-2 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-[#0f1c36] focus:ring-[#0f1c36]"
                  />
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Roll No
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Student Name
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Category
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Allotted Paper
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Final Mode Chances
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 transition">
                    <td className="pl-5 pr-2 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.id)}
                        onChange={() => toggleSelectOne(s.id)}
                        className="rounded border-slate-300 text-[#0f1c36] focus:ring-[#0f1c36]"
                      />
                    </td>
                    <td className="px-4 py-4 text-sm font-bold text-[#0f172a] whitespace-nowrap">
                      {s.roll_no}
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm font-bold text-[#0f172a]">{s.name}</div>
                      {(s.contact_person || s.place) && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {[s.contact_person, s.place].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-[#854d0e] text-xs font-bold whitespace-nowrap">
                        {s.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {s.allotted_paper ? (
                        <button
                          type="button"
                          onClick={() => onPreview(s.allotted_paper)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold max-w-[190px] transition"
                          title={s.allotted_paper.title}
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{s.allotted_paper.title}</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">No paper</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg font-mono text-xs font-bold ${
                            s.final_max_chances !== -1 && s.final_chances_used >= s.final_max_chances
                              ? 'bg-red-50 text-red-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {s.final_chances_used} / {s.final_max_chances === -1 ? '∞' : s.final_max_chances}
                        </span>

                        <select
                          value={s.final_max_chances}
                          disabled={updatingChancesId === s.id}
                          onChange={(e) =>
                            handleChances(s, { final_max_chances: Number(e.target.value) })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-50 text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0f1c36]"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              Max {n}
                            </option>
                          ))}
                          <option value={-1}>∞ Unlimited</option>
                        </select>

                        <button
                          type="button"
                          disabled={updatingChancesId === s.id || s.final_max_chances === -1 || s.final_max_chances >= 5}
                          onClick={() => handleChances(s, { action: 'increment' })}
                          className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-900 text-xs font-bold transition"
                          title="Add 1 chance"
                        >
                          +1
                        </button>

                        <button
                          type="button"
                          disabled={updatingChancesId === s.id || s.final_max_chances === -1 || s.final_max_chances >= 5}
                          onClick={() => handleChances(s, { action: 'grant5' })}
                          className="px-2.5 py-1 rounded-lg bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-40 text-[#facc15] text-xs font-semibold transition whitespace-nowrap"
                        >
                          Grant 5
                        </button>

                        {updatingChancesId === s.id && (
                          <CircularLoader size="xs" className="text-[#0f1c36] ml-0.5" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={
                            updatingChancesId === s.id ||
                            deletingId === s.id ||
                            s.final_chances_used === 0
                          }
                          onClick={() => handleChances(s, { action: 'reset_used' })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-800 text-xs font-semibold transition"
                          title="Reset used Final Mode chances to 0"
                        >
                          {updatingChancesId === s.id ? (
                            <CircularLoader size="xs" className="text-amber-800" />
                          ) : (
                            <RotateCcw className="w-3.5 h-3.5" />
                          )}
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === s.id}
                          onClick={() => setModalStudent(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 text-xs font-semibold transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === s.id}
                          onClick={() => handleDeleteOne(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-600 text-xs font-semibold transition"
                        >
                          {deletingId === s.id ? (
                            <CircularLoader size="xs" className="text-red-600" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>{deletingId === s.id ? 'Deleting...' : 'Delete'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {students.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-medium text-slate-500">
              Showing <span className="font-bold text-slate-700">{startIdx + 1}</span>–
              <span className="font-bold text-slate-700">
                {Math.min(startIdx + PAGE_SIZE, students.length)}
              </span>{' '}
              of <span className="font-bold text-slate-700">{students.length}</span> students
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 text-xs font-semibold transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`min-w-[32px] h-8 px-2.5 rounded-lg text-xs font-bold transition ${
                    pageNum === safePage
                      ? 'bg-[#0f1c36] text-[#facc15] shadow-sm'
                      : 'border border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 text-xs font-semibold transition"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {modalStudent !== undefined && (
        <StudentModal
          student={modalStudent}
          categories={categories}
          onClose={() => setModalStudent(undefined)}
          onSaved={onRefresh}
          onToast={onToast}
        />
      )}
    </div>
  );
}

