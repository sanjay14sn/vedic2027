import React, { useState, useMemo, useEffect } from 'react';
import {
  Download,
  Search,
  ShieldAlert,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Trash2
} from 'lucide-react';
import CircularLoader from '../CircularLoader';
import { api } from '../../api';

export default function AttendanceTab({ attendance, categories = [], onRefresh, onToast }) {
  const PAGE_SIZE = 10;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [warningsFilter, setWarningsFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const categoryOptions = useMemo(() => {
    const names = new Set(categories.map((c) => c.name));
    attendance.forEach((r) => {
      if (r.category_name) names.add(r.category_name);
    });
    return Array.from(names);
  }, [categories, attendance]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance.filter((rec) => {
      if (categoryFilter !== 'all' && rec.category_name !== categoryFilter) return false;
      if (modeFilter !== 'all' && String(rec.mode).toLowerCase() !== modeFilter) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      const w = Number(rec.warnings) || 0;
      if (warningsFilter === 'with' && w === 0) return false;
      if (warningsFilter === 'none' && w > 0) return false;
      if (q) {
        const hay = `${rec.roll_no || ''} ${rec.student_name || ''} ${rec.paper_title || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [attendance, search, categoryFilter, modeFilter, statusFilter, warningsFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, modeFilter, statusFilter, warningsFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const allPageSelected =
    paginated.length > 0 && paginated.every((rec) => selectedIds.includes(rec.id));

  function toggleSelectAllPage() {
    const pageIds = paginated.map((r) => r.id);
    if (allPageSelected) {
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

  async function handleDownload() {
    try {
      await api.downloadAttendanceExcel();
    } catch (err) {
      onToast(err.message || 'Failed to download attendance', 'error');
    }
  }

  async function handleDeleteOne(rec) {
    if (deletingId !== null) return;
    if (!window.confirm(`Delete attendance record for ${rec.student_name} (${rec.roll_no})?`)) {
      return;
    }
    setDeletingId(rec.id);
    try {
      await api.deleteAttendance(rec.id);
      setSelectedIds((prev) => prev.filter((id) => id !== rec.id));
      if (onRefresh) await onRefresh();
      onToast(`Deleted attendance record for ${rec.student_name}`);
    } catch (err) {
      onToast(err.message || 'Failed to delete attendance record', 'error');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0 || bulkDeleting) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected attendance record(s)?`)) return;
    setBulkDeleting(true);
    try {
      await api.bulkDeleteAttendance(selectedIds);
      const count = selectedIds.length;
      setSelectedIds([]);
      if (onRefresh) await onRefresh();
      onToast(`Deleted ${count} attendance record(s)`);
    } catch (err) {
      onToast(err.message || 'Failed to delete selected records', 'error');
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleClearAll() {
    if (attendance.length === 0 || clearingAll) return;
    if (!window.confirm(`Clear all ${attendance.length} attendance records from the database?`)) {
      return;
    }
    setClearingAll(true);
    try {
      await api.clearAllAttendance();
      setSelectedIds([]);
      if (onRefresh) await onRefresh();
      onToast('All attendance records cleared from database');
    } catch (err) {
      onToast(err.message || 'Failed to clear attendance records', 'error');
    } finally {
      setClearingAll(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#0f172a]">
              Attendance Records ({filtered.length} of {attendance.length})
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Every participant who opens and completes or exits a session is logged here along with
              security warnings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              Download Attendance (Excel)
            </button>

            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
              >
                {bulkDeleting ? (
                  <CircularLoader size="xs" className="text-white" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>
                  {bulkDeleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={clearingAll || attendance.length === 0}
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 disabled:opacity-50 border border-red-200/70 text-red-600 text-xs sm:text-sm font-semibold transition"
            >
              {clearingAll ? (
                <CircularLoader size="xs" className="text-red-600" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span>{clearingAll ? 'Clearing...' : 'Clear All'}</span>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roll no, name, paper..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            <option value="all">All Modes</option>
            <option value="practice">Practice</option>
            <option value="final">Final</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            <option value="all">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="In Progress">In Progress</option>
            <option value="Exited">Exited</option>
            <option value="Time Up">Time Up</option>
          </select>

          <select
            value={warningsFilter}
            onChange={(e) => setWarningsFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            <option value="all">All Warnings</option>
            <option value="with">With Warnings (&gt; 0)</option>
            <option value="none">Clean (0 Warnings)</option>
          </select>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70">
                <th className="pl-5 pr-2 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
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
                  Mode
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Warnings
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Date &amp; Time
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-slate-400">
                    {attendance.length === 0
                      ? 'No attendance records yet. Log in as a student and finish a session to see it here.'
                      : 'No attendance records match the current filters.'}
                  </td>
                </tr>
              ) : (
                paginated.map((rec) => {
                  const warningCount = Number(rec.warnings) || 0;
                  const isDeleting = deletingId === rec.id;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/60 transition">
                      <td className="pl-5 pr-2 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(rec.id)}
                          onChange={() => toggleSelectOne(rec.id)}
                          className="rounded border-slate-300 text-[#0f1c36] focus:ring-[#0f1c36]"
                        />
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-[#0f172a] whitespace-nowrap">
                        {rec.roll_no}
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm font-semibold text-[#0f172a]">
                          {rec.student_name}
                        </div>
                        {rec.paper_title && (
                          <div className="text-xs text-slate-400 truncate max-w-[260px]">
                            {rec.paper_title}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-[#854d0e] text-xs font-bold whitespace-nowrap">
                          {rec.category_name}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide ${
                            rec.mode === 'final'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {String(rec.mode).toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                            rec.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : rec.status === 'In Progress'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {warningCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold whitespace-nowrap">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            {warningCount} {warningCount === 1 ? 'Warning' : 'Warnings'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold whitespace-nowrap">
                            <ShieldCheck className="w-3.5 h-3.5" />0
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(rec.ended_at || rec.started_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteOne(rec)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-600 text-xs font-semibold transition"
                        >
                          {isDeleting ? (
                            <CircularLoader size="xs" className="text-red-600" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {filtered.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-medium text-slate-500">
              Showing <span className="font-bold text-slate-700">{startIdx + 1}</span>–
              <span className="font-bold text-slate-700">
                {Math.min(startIdx + PAGE_SIZE, filtered.length)}
              </span>{' '}
              of <span className="font-bold text-slate-700">{filtered.length}</span> records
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
    </div>
  );
}
