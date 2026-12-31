import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Settings,
  Award,
  FileText,
  Users,
  ClipboardList,
  LogOut
} from 'lucide-react';
import VedicLogo from '../components/VedicLogo';
import CircularLoader from '../components/CircularLoader';
import PdfPreviewModal from '../components/PdfPreviewModal';
import SettingsTab from '../components/admin/SettingsTab';
import CategoriesTab from '../components/admin/CategoriesTab';
import PapersTab from '../components/admin/PapersTab';
import StudentsTab from '../components/admin/StudentsTab';
import AttendanceTab from '../components/admin/AttendanceTab';
import { api } from '../api';

export default function AdminDashboard({ onLogout, onLogoChange, onToast }) {
  const [activeTab, setActiveTab] = useState('settings');
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [papers, setPapers] = useState([]);
  const [studentsData, setStudentsData] = useState({ students: [], totalCount: 0 });
  const [attendance, setAttendance] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentCategory, setStudentCategory] = useState('all');
  const [previewPaper, setPreviewPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const initialLoadedRef = useRef(false);

  const loadAll = useCallback(async () => {
    try {
      const [s, c, p, st, a] = await Promise.all([
        api.getSettings(),
        api.getCategories(),
        api.getPapers(),
        api.getStudents({ search: studentSearch, category: studentCategory }),
        api.getAttendance()
      ]);
      setSettings(s);
      setCategories(c);
      setPapers(p);
      setStudentsData(st);
      setAttendance(a);
      if (onLogoChange) onLogoChange(s.logo_url);
      initialLoadedRef.current = true;
    } catch (err) {
      if (err.status === 401) {
        onLogout();
      } else {
        onToast(err.message || 'Failed to load dashboard data', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [studentSearch, studentCategory, onLogout, onLogoChange, onToast]);

  useEffect(() => {
    if (!initialLoadedRef.current) {
      loadAll();
      return;
    }
    let cancelled = false;
    setStudentsLoading(true);
    api
      .getStudents({ search: studentSearch, category: studentCategory })
      .then((st) => {
        if (!cancelled) setStudentsData(st);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) onLogout();
        else onToast(err.message || 'Failed to filter students', 'error');
      })
      .finally(() => {
        if (!cancelled) setStudentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [studentSearch, studentCategory, onLogout, onToast]);

  function handleSettingsUpdated(updated) {
    setSettings(updated);
    if (onLogoChange) onLogoChange(updated.logo_url);
    // Refresh students so allotted paper reflects practice/final mode switch
    api
      .getStudents({ search: studentSearch, category: studentCategory })
      .then(setStudentsData)
      .catch(() => {});
  }

  const tabs = [
    { id: 'settings', label: 'Settings & Access', icon: Settings },
    { id: 'categories', label: `Categories (${categories.length})`, icon: Award },
    { id: 'papers', label: `Question Papers (${papers.length})`, icon: FileText },
    { id: 'students', label: `Students (${studentsData.totalCount})`, icon: Users },
    { id: 'attendance', label: `Attendance (${attendance.length})`, icon: ClipboardList }
  ];

  const modeLabel = (settings?.mode || 'practice').toUpperCase();

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex flex-col">
      {/* Top Dark Navy Header */}
      <header className="sticky top-0 z-40 bg-[#0f1c36] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
            {/* Left Brand */}
            <div className="flex items-center gap-3.5">
              <VedicLogo logoUrl={settings?.logo_url} size="sm" />
              <div>
                <h1 className="text-lg font-extrabold tracking-tight leading-tight">
                  Admin Dashboard
                </h1>
                <p className="text-xs font-medium text-[#facc15] mt-0.5">
                  Vedic mathematics National level online competition 2027
                </p>
              </div>
            </div>

            {/* Right Mode Badge & Logout */}
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wider ${
                  modeLabel === 'FINAL'
                    ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                    : 'bg-white/10 text-[#facc15] border border-white/10'
                }`}
              >
                MODE: {modeLabel}
              </span>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>

          {/* Tabs Bar */}
          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-[#f4f6fa] text-[#0f172a]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Tab Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-slate-500">
            <CircularLoader size="lg" className="text-[#0f1c36]" />
            <span>Loading dashboard...</span>
          </div>
        ) : (
          <>
            {activeTab === 'settings' && (
              <SettingsTab
                settings={settings}
                onSettingsUpdated={handleSettingsUpdated}
                onToast={onToast}
              />
            )}
            {activeTab === 'categories' && (
              <CategoriesTab
                categories={categories}
                onRefresh={loadAll}
                onToast={onToast}
              />
            )}
            {activeTab === 'papers' && (
              <PapersTab
                papers={papers}
                categories={categories}
                onRefresh={loadAll}
                onPreview={setPreviewPaper}
                onToast={onToast}
              />
            )}
            {activeTab === 'students' && (
              <StudentsTab
                students={studentsData.students}
                totalCount={studentsData.totalCount}
                categories={categories}
                search={studentSearch}
                categoryFilter={studentCategory}
                loading={studentsLoading}
                onSearchChange={setStudentSearch}
                onCategoryFilterChange={setStudentCategory}
                onRefresh={loadAll}
                onPreview={setPreviewPaper}
                onToast={onToast}
              />
            )}
            {activeTab === 'attendance' && (
              <AttendanceTab
                attendance={attendance}
                categories={categories}
                onRefresh={loadAll}
                onToast={onToast}
              />
            )}
          </>
        )}
      </main>

      <PdfPreviewModal paper={previewPaper} onClose={() => setPreviewPaper(null)} />
    </div>
  );
}

