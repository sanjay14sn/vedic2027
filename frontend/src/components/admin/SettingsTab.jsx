import React, { useState, useEffect, useRef } from 'react';
import { Settings, BookOpen, Award, Calendar, Clock, Image as ImageIcon, Upload, RotateCcw } from 'lucide-react';
import VedicLogo from '../VedicLogo';
import CircularLoader from '../CircularLoader';
import { api } from '../../api';

export default function SettingsTab({ settings, onSettingsUpdated, onToast }) {
  const [form, setForm] = useState({
    mode: 'practice',
    session_time_limit: 30,
    window_duration_days: 7,
    default_final_max_chances: 1,
    access_start: '',
    access_end: '',
    competition_date: '',
    competition_time: ''
  });
  const [saving, setSaving] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [resettingLogo, setResettingLogo] = useState(false);
  const logoInputRef = useRef(null);

  const logoBusy = uploadingLogo || resettingLogo;

  useEffect(() => {
    if (settings) {
      setForm({
        mode: settings.mode || 'practice',
        session_time_limit: settings.session_time_limit ?? 30,
        window_duration_days: settings.window_duration_days ?? 7,
        default_final_max_chances: settings.default_final_max_chances ?? 1,
        access_start: settings.access_start || '',
        access_end: settings.access_end || '',
        competition_date: settings.competition_date || '',
        competition_time: settings.competition_time || ''
      });
    }
  }, [settings]);

  function handleWindowDaysChange(daysVal) {
    const days = Number(daysVal);
    setForm((prev) => {
      const next = { ...prev, window_duration_days: daysVal };
      if (days > 0 && prev.access_start) {
        const startDate = new Date(prev.access_start);
        if (!isNaN(startDate.getTime())) {
          const endDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);
          const pad = (n) => String(n).padStart(2, '0');
          next.access_end = `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(
            endDate.getDate()
          )}T${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;
        }
      }
      return next;
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateSettings(form);
      onSettingsUpdated(updated);
      onToast('Access settings saved successfully');
    } catch (err) {
      onToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSchedule(e) {
    e.preventDefault();
    setSavingSchedule(true);
    try {
      const updated = await api.updateSettings(form);
      onSettingsUpdated(updated);
      onToast('Competition date & time saved');
    } catch (err) {
      onToast(err.message || 'Failed to save competition schedule', 'error');
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleLogoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const data = await api.uploadLogo(file);
      onSettingsUpdated({ ...settings, logo_url: data.logo_url });
      onToast('Custom competition logo uploaded');
    } catch (err) {
      onToast(err.message || 'Failed to upload logo', 'error');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleResetLogo() {
    setResettingLogo(true);
    try {
      await api.resetLogo();
      onSettingsUpdated({ ...settings, logo_url: null });
      onToast('Restored default ornate crimson & gold SVG badge');
    } catch (err) {
      onToast(err.message || 'Failed to reset logo', 'error');
    } finally {
      setResettingLogo(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Access Control Card + Separate Competition Date & Time Card */}
      <div className="lg:col-span-8 space-y-6">
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7 relative"
        >
        <div className="flex items-center justify-between gap-2.5 mb-6">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#eab308]" />
            <h2 className="text-lg font-bold text-[#0f172a]">
              Competition Mode &amp; Access Control
            </h2>
          </div>
          {saving && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <CircularLoader size="xs" className="text-[#0f1c36]" />
              <span>Saving to database...</span>
            </span>
          )}
        </div>

        {/* Mode Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <button
            type="button"
            disabled={saving}
            onClick={() => setForm((f) => ({ ...f, mode: 'practice' }))}
            className={`text-left p-4 rounded-xl border-2 transition disabled:opacity-60 ${
              form.mode === 'practice'
                ? 'bg-[#fefce8] border-[#eab308] shadow-sm'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm text-[#0f172a] mb-1.5">
              <BookOpen className="w-4 h-4 text-[#ca8a04]" />
              <span>Practice Mode</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Unlimited attempts. Students can practice all papers uploaded for their category.
            </p>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => setForm((f) => ({ ...f, mode: 'final' }))}
            className={`text-left p-4 rounded-xl border-2 transition disabled:opacity-60 ${
              form.mode === 'final'
                ? 'bg-red-50/70 border-red-400 shadow-sm'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm text-[#991b1b] mb-1.5">
              <Award className="w-4 h-4 text-red-600" />
              <span>Final Mode</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Shows 1 active paper per category. Admin controls 1–5 or Unlimited (∞) allowed chances
              per student.
            </p>
          </button>
        </div>

        {/* 3-Column Numeric / Select Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Session Time Limit (Minutes)
            </label>
            <input
              type="number"
              min={1}
              max={300}
              disabled={saving}
              value={form.session_time_limit}
              onChange={(e) => setForm((f) => ({ ...f, session_time_limit: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Window Duration (Days)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              disabled={saving}
              value={form.window_duration_days}
              onChange={(e) => handleWindowDaysChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Default Final Mode Max Chances
            </label>
            <select
              disabled={saving}
              value={form.default_final_max_chances}
              onChange={(e) =>
                setForm((f) => ({ ...f, default_final_max_chances: Number(e.target.value) }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Chance' : 'Chances'}
                </option>
              ))}
              <option value={-1}>∞ Infinity (Unlimited)</option>
            </select>
          </div>
        </div>

        {/* 2-Column Date/Time Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              Access Start Date &amp; Time
            </label>
            <input
              type="datetime-local"
              disabled={saving}
              value={form.access_start}
              onChange={(e) => setForm((f) => ({ ...f, access_start: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              Access End Date &amp; Time
            </label>
            <input
              type="datetime-local"
              disabled={saving}
              value={form.access_end}
              onChange={(e) => setForm((f) => ({ ...f, access_end: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-60 text-[#facc15] text-sm font-semibold shadow-sm transition min-w-[196px]"
        >
          {saving ? (
            <>
              <CircularLoader size="sm" className="text-[#facc15]" />
              <span>Saving Settings...</span>
            </>
          ) : (
            <span>Save Access Settings</span>
          )}
        </button>
        </form>

        {/* Separate Card: Competition Date & Time (Displayed on Student Login) */}
        <form
          onSubmit={handleSaveSchedule}
          className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7"
        >
          <div className="flex items-center justify-between gap-2.5 mb-2">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-[#eab308]" />
              <h2 className="text-lg font-bold text-[#0f172a]">
                Competition Date &amp; Time
              </h2>
            </div>
            {savingSchedule && (
              <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
                <CircularLoader size="xs" className="text-[#0f1c36]" />
                <span>Saving...</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mb-5">
            Displayed on the Student Login page so participants can see the official competition
            schedule.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#eab308]" />
                Competition Date
              </label>
              <input
                type="date"
                disabled={savingSchedule}
                value={form.competition_date}
                onChange={(e) => setForm((f) => ({ ...f, competition_date: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-[#eab308]" />
                Competition Time
              </label>
              <input
                type="time"
                disabled={savingSchedule}
                value={form.competition_time}
                onChange={(e) => setForm((f) => ({ ...f, competition_time: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/15 focus:border-[#0f1c36]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSchedule}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-60 text-[#facc15] text-sm font-semibold shadow-sm transition min-w-[196px]"
          >
            {savingSchedule ? (
              <>
                <CircularLoader size="sm" className="text-[#facc15]" />
                <span>Saving Schedule...</span>
              </>
            ) : (
              <span>Save Date &amp; Time</span>
            )}
          </button>
        </form>
      </div>

      {/* Right Card: Competition Logo */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 mb-5">
          <ImageIcon className="w-5 h-5 text-[#eab308]" />
          <h2 className="text-lg font-bold text-[#0f172a]">Competition Logo</h2>
        </div>

        <div className="relative my-2 flex items-center justify-center">
          <VedicLogo logoUrl={settings?.logo_url} size="lg" />
          {logoBusy && (
            <div className="absolute inset-0 rounded-full bg-white/75 backdrop-blur-[1px] flex items-center justify-center">
              <CircularLoader size="lg" className="text-[#0f1c36]" />
            </div>
          )}
        </div>

        <p className="text-xs text-slate-500 leading-relaxed mt-4 mb-5 max-w-[260px]">
          {settings?.logo_url
            ? 'Custom competition logo is active across all admin and student screens.'
            : 'Default ornate crimson & gold SVG badge is active. Upload a PNG/JPG file to override it across all screens.'}
        </p>

        <input
          ref={logoInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={handleLogoChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={logoBusy}
          onClick={() => logoInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#f5b418] hover:bg-[#e5a60e] disabled:opacity-60 text-[#0f172a] text-sm font-semibold shadow-sm transition min-w-[186px]"
        >
          {uploadingLogo ? (
            <>
              <CircularLoader size="sm" className="text-[#0f172a]" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              <span>Upload Custom Logo</span>
            </>
          )}
        </button>

        {settings?.logo_url && (
          <button
            type="button"
            disabled={logoBusy}
            onClick={handleResetLogo}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 disabled:opacity-50 transition"
          >
            {resettingLogo ? (
              <>
                <CircularLoader size="xs" className="text-slate-500" />
                <span>Restoring...</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Default SVG Badge</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
