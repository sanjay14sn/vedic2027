import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Upload,
  FileText,
  Eye,
  Trash2,
  Check,
  Search,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import CircularLoader from '../CircularLoader';
import { api } from '../../api';

export default function PapersTab({ papers, categories, onRefresh, onPreview, onToast }) {
  const PAGE_SIZE = 10;
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState('practice');
  const [categoryName, setCategoryName] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [activatingId, setActivatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!categoryName && categories.length > 0) {
      setCategoryName(categories[0].name);
    }
  }, [categories, categoryName]);

  const categoryOptions = useMemo(() => {
    const names = new Set(categories.map((c) => c.name));
    papers.forEach((p) => {
      if (p.category_name) names.add(p.category_name);
    });
    return Array.from(names);
  }, [categories, papers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((p) => {
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (categoryFilter !== 'all' && p.category_name !== categoryFilter) return false;
      if (q) {
        const hay = `${p.title || ''} ${p.file_name || ''} ${p.category_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [papers, search, modeFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, modeFilter, categoryFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  async function handlePublish(e) {
    e.preventDefault();
    if (!title.trim()) {
      onToast('Please enter a Paper Title', 'error');
      return;
    }
    const targetCategory = categoryName || categories[0]?.name || 'Category A';
    setPublishing(true);
    try {
      await api.createPaper({
        title: title.trim(),
        mode,
        category_name: targetCategory,
        pdfFile
      });
      setTitle('');
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onRefresh();
      onToast('Question paper published successfully');
    } catch (err) {
      onToast(err.message || 'Failed to publish paper', 'error');
    } finally {
      setPublishing(false);
    }
  }

  async function handleActivate(paper) {
    if (activatingId !== null) return;
    setActivatingId(paper.id);
    try {
      await api.activatePaper(paper.id);
      await onRefresh();
      onToast(`"${paper.title}" is now the active Final paper for ${paper.category_name}`);
    } catch (err) {
      onToast(err.message || 'Failed to activate paper', 'error');
    } finally {
      setActivatingId(null);
    }
  }

  async function handleDelete(paper) {
    if (deletingId !== null) return;
    if (!window.confirm(`Delete "${paper.title}"?`)) return;
    setDeletingId(paper.id);
    try {
      await api.deletePaper(paper.id);
      await onRefresh();
      onToast('Question paper deleted');
    } catch (err) {
      onToast(err.message || 'Failed to delete paper', 'error');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <form
        onSubmit={handlePublish}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7"
      >
        <div className="flex items-center gap-2.5 mb-5">
          <Upload className="w-5 h-5 text-[#eab308]" />
          <h2 className="text-lg font-bold text-[#0f172a]">Upload PDF Question Paper</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 mb-4">
          <input
            type="text"
            value={title}
            disabled={publishing}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Paper Title"
            required
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          />

          <select
            value={mode}
            disabled={publishing}
            onChange={(e) => setMode(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            <option value="practice">Practice Mode (Multiple)</option>
            <option value="final">Final Mode (Single Active)</option>
          </select>

          <select
            value={categoryName}
            disabled={publishing}
            onChange={(e) => setCategoryName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
            className="hidden"
          />

          <button
            type="button"
            disabled={publishing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-[#eab308] bg-[#fefce8] hover:bg-[#fef9c3] disabled:opacity-60 text-[#854d0e] text-xs font-semibold transition truncate"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span className="truncate">{pdfFile ? pdfFile.name : 'Choose PDF (Optional)'}</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-60 text-[#facc15] text-sm font-semibold shadow-sm transition min-w-[152px]"
        >
          {publishing ? (
            <>
              <CircularLoader size="sm" className="text-[#facc15]" />
              <span>Publishing...</span>
            </>
          ) : (
            <span>Publish Paper</span>
          )}
        </button>
      </form>

      {/* Papers Table with Search, Filter & Pagination */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Search & Filter Toolbar */}
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#0f172a]">
            Published Question Papers ({filtered.length} of {papers.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] sm:w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or file..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
              />
            </div>

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            >
              <option value="all">All Modes</option>
              <option value="practice">Practice</option>
              <option value="final">Final</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70">
                <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Paper Title
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Mode
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Category
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  File
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-400">
                    {papers.length === 0
                      ? 'No question papers uploaded yet.'
                      : 'No question papers match the current search or filter.'}
                  </td>
                </tr>
              ) : (
                paginated.map((paper) => {
                  const isActivating = activatingId === paper.id;
                  const isDeleting = deletingId === paper.id;
                  return (
                    <tr key={paper.id} className="hover:bg-slate-50/60 transition">
                      <td className="px-6 py-4 text-sm font-bold text-[#0f172a]">{paper.title}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          {paper.mode === 'final' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-bold tracking-wide">
                              FINAL
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold tracking-wide">
                              PRACTICE
                            </span>
                          )}

                          {paper.mode === 'final' &&
                            (paper.is_active ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                                <Check className="w-3 h-3" />
                                Active
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isActivating}
                                onClick={() => handleActivate(paper)}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50 text-slate-600 text-[11px] font-semibold transition"
                              >
                                {isActivating && (
                                  <CircularLoader size="xs" className="text-emerald-700" />
                                )}
                                <span>Set Active</span>
                              </button>
                            ))}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-[#854d0e] text-xs font-bold whitespace-nowrap">
                          {paper.category_name}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500 font-medium">
                        {paper.file_name}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onPreview(paper)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(paper)}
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
              of <span className="font-bold text-slate-700">{filtered.length}</span> papers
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
