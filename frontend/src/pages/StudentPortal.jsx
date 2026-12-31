import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  Shield,
  BookOpen,
  Award,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Maximize2,
  LogOut,
  ShieldAlert,
  Lock,
  Calendar
} from 'lucide-react';
import VedicLogo from '../components/VedicLogo';
import CircularLoader from '../components/CircularLoader';
import { api, resolveAssetUrl } from '../api';

function formatTimerSpaced(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')} : ${String(secs).padStart(2, '0')}`;
}

export default function StudentPortal({ publicConfig, onOpenAdmin, onToast }) {
  const [studentName, setStudentName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [showRollNo, setShowRollNo] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Active exam/portal state
  const [portalData, setPortalData] = useState(null); // { student, settings, papers }
  const [agreed, setAgreed] = useState(false);
  const [startingExam, setStartingExam] = useState(false);
  const [activeSession, setActiveSession] = useState(null); // { sessionId, paper, durationMinutes }
  const [activePaper, setActivePaper] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [fitWidth, setFitWidth] = useState(false);
  const [securityBlocked, setSecurityBlocked] = useState(false);
  const [securityReason, setSecurityReason] = useState('');
  const [violationCount, setViolationCount] = useState(0);
  const finishingRef = useRef(false);

  // Anti-cheat: block tab switching, window blur, screenshot/print/save/copy/DevTools shortcuts
  useEffect(() => {
    if (!activeSession) return;

    const triggerBlock = (reason, countViolation = true) => {
      setSecurityBlocked(true);
      setSecurityReason(reason);
      if (countViolation) {
        setViolationCount((c) => c + 1);
        if (activeSession?.sessionId) {
          api.recordStudentWarning(activeSession.sessionId).catch(() => {});
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerBlock('Tab switching or minimizing the exam window is not allowed.');
      }
    };

    const handleWindowBlur = () => {
      triggerBlock('Leaving the exam window or opening another app/tool is not allowed.');
    };

    const handleKeyDown = (e) => {
      const key = String(e.key || '').toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // PrintScreen / macOS screenshot (Cmd+Shift+3/4/5) / Windows Snipping (Meta+Shift+S)
      if (
        key === 'printscreen' ||
        (e.metaKey && e.shiftKey && ['3', '4', '5', 's'].includes(key)) ||
        (e.ctrlKey && e.shiftKey && key === 's')
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerBlock('Screenshots and screen capture shortcuts are disabled during the exam.');
        onToast('Screenshots are not allowed during the exam', 'error');
        return;
      }

      // Block Print, Save, Copy, Cut, View Source, DevTools
      if (
        key === 'f12' ||
        (ctrlOrMeta && ['p', 's', 'c', 'x', 'u'].includes(key)) ||
        (ctrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        e.preventDefault();
        e.stopPropagation();
        onToast('Copy, print, save, and developer shortcuts are disabled during the exam', 'error');
      }
    };

    const handleKeyUp = (e) => {
      if (String(e.key || '').toLowerCase() === 'printscreen') {
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerBlock('Screenshots are disabled during the exam.');
      }
    };

    const handleBeforePrint = (e) => {
      e.preventDefault();
      triggerBlock('Printing the question paper is not allowed.');
    };

    const handleCopyOrCut = (e) => {
      e.preventDefault();
      onToast('Copying content is disabled during the exam', 'error');
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    // Prevent browser back button during active exam
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
      onToast('Back button is disabled during the exam', 'error');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [activeSession, onToast]);

  function requestExamFullscreen() {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  useEffect(() => {
    if (!activeSession) return;
    if (secondsLeft <= 0) {
      handleFinishAndExit('Time Up');
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession, secondsLeft]);

  async function handleStudentLogin(e) {
    e.preventDefault();
    const trimmedName = studentName.trim();
    const trimmedRoll = rollNo.trim();
    if (!trimmedName || !trimmedRoll) {
      setError('Please enter both Student Name and Roll Number.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const data = await api.studentLogin(trimmedName, trimmedRoll);
      setPortalData(data);
      setAgreed(false);
    } catch (err) {
      setError(err.message || 'Unable to log in');
    } finally {
      setLoading(false);
    }
  }

  async function handleAgreeAndStart() {
    if (!portalData || !agreed || startingExam) return;
    const { student, papers, settings } = portalData;
    if (!papers || papers.length === 0) return;

    setStartingExam(true);
    try {
      const firstPaper = papers[0];
      const session = await api.startStudentSession(student.roll_no, firstPaper.id);
      finishingRef.current = false;
      setPortalData((prev) => (prev ? { ...prev, student: session.student } : prev));
      setActiveSession(session);
      setActivePaper(firstPaper);
      setSecondsLeft((session.durationMinutes || settings.sessionTimeLimit || 30) * 60);
      setZoom(100);
      setFitWidth(window.innerWidth < 768);
      setSecurityBlocked(false);
      setSecurityReason('');
      setViolationCount(0);
      requestExamFullscreen();
    } catch (err) {
      onToast(err.message || 'Unable to start exam session', 'error');
    } finally {
      setStartingExam(false);
    }
  }

  async function handleFinishAndExit(status = 'Completed') {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setFinishing(true);
    try {
      if (activeSession) {
        const record = await api.finishStudentSession(
          activeSession.sessionId,
          status,
          violationCount
        );
        onToast(`Session ${record.status.toLowerCase()} — attendance recorded`);
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setActiveSession(null);
      setActivePaper(null);
      setPortalData(null);
      setSecurityBlocked(false);
      setViolationCount(0);
      setStudentName('');
      setRollNo('');
      setError('');
    } catch (err) {
      finishingRef.current = false;
      onToast(err.message || 'Failed to finish session', 'error');
    } finally {
      setFinishing(false);
    }
  }

  const logoUrl = portalData?.settings?.logoUrl ?? publicConfig?.logoUrl;
  const mode = (portalData?.settings?.mode || publicConfig?.mode || 'practice').toLowerCase();

  const formattedCompetitionDate = (() => {
    const raw = publicConfig?.competitionDate || '';
    if (!raw) return '';
    const [y, m, d] = raw.split('-').map(Number);
    if (!y || !m || !d) return raw;
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  })();

  const formattedCompetitionTime = (() => {
    const raw = publicConfig?.competitionTime || '';
    if (!raw) return '';
    const [hh, mm] = raw.split(':').map(Number);
    if (isNaN(hh) || isNaN(mm)) return raw;
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    return d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  })();

  // 1. Active Question Paper Workspace (Screenshot 2)
  if (portalData && activeSession && activePaper) {
    const { student, papers, settings } = portalData;
    const isFinal = settings.mode === 'final';
    const isLowTime = secondsLeft <= 120;

    return (
      <div
        className="exam-no-print min-h-screen flex flex-col bg-[#eef2f7] select-none"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        {/* Fullscreen Blackout Security Shield on Tab Switch / Window Blur / Screenshot Attempt */}
        {securityBlocked && (
          <div className="fixed inset-0 z-50 bg-[#0b152a]/95 backdrop-blur-xl flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-7 text-center border border-red-200 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-extrabold text-[#0f172a]">Exam Screen Protected</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{securityReason}</p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Warnings Recorded: {violationCount}</span>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setSecurityBlocked(false);
                    requestExamFullscreen();
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] text-[#facc15] text-sm font-bold shadow-sm transition"
                >
                  Resume Exam
                </button>
                <button
                  type="button"
                  disabled={finishing}
                  onClick={() => handleFinishAndExit('Exited')}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition"
                >
                  Finish &amp; Exit
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Sticky Top Dark Navy Header */}
        <header className="sticky top-0 z-40 bg-[#0f1c36] text-white px-3 sm:px-6 py-2.5 sm:py-3 shadow-md">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
              <VedicLogo logoUrl={logoUrl} size="sm" className="shrink-0" />
              <div className="min-w-0 flex-1">
                <h1 className="text-xs sm:text-base font-extrabold tracking-tight truncate">
                  Vedic mathematics National level online competition 2027
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-300 truncate mt-0.5">
                  {student.name} ({student.roll_no}) •{' '}
                  <span className="text-[#facc15] font-semibold">{student.category_name}</span> •{' '}
                  <span className="font-semibold uppercase">{settings.mode} MODE</span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto">
              {/* Gold Timer Pill */}
              <div
                className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl font-mono text-xs sm:text-base font-extrabold shadow-sm flex-1 sm:flex-none ${
                  isLowTime
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'bg-[#f5b418] text-[#0f172a]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{formatTimerSpaced(secondsLeft)}</span>
              </div>

              {/* Green Finish & Exit Button */}
              <button
                type="button"
                disabled={finishing}
                onClick={() => handleFinishAndExit('Completed')}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm transition flex-1 sm:flex-none whitespace-nowrap"
              >
                {finishing ? (
                  <>
                    <CircularLoader size="sm" className="text-white" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>Finish &amp; Exit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-2 sm:px-5 py-2.5 sm:py-3.5 flex flex-col gap-2.5 sm:gap-3">
          {/* Practice Paper Selector Bar */}
          {!isFinal && papers.length > 0 && (
            <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-sm px-3 sm:px-4 py-2 sm:py-2.5 flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-700 shrink-0 mr-1">
                PRACTICE PAPER:
              </span>
              {papers.map((paper) => {
                const isSelected = activePaper.id === paper.id;
                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => setActivePaper(paper)}
                    className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition ${
                      isSelected
                        ? 'bg-[#8b0000] text-white shadow-sm ring-2 ring-[#8b0000]/20'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                    }`}
                  >
                    {paper.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Paper Viewer Container */}
          <div className="flex-1 flex flex-col bg-white rounded-xl sm:rounded-2xl border border-slate-300/80 shadow-lg overflow-hidden">
            {/* Viewer Dark Navy Toolbar */}
            <div className="bg-[#0f1c36] text-white px-3 sm:px-5 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 border-b border-slate-700">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <FileText className="w-4 h-4 text-[#facc15] shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-white truncate max-w-[220px] sm:max-w-none">
                  {activePaper.title}
                </span>
                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-[#f5b418] text-[#0f172a] text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                  {student.category_name}
                </span>
                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/50 text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase whitespace-nowrap">
                  VIEW ONLY
                </span>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/15 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFitWidth(false);
                      setZoom((z) => Math.max(75, z - 15));
                    }}
                    className="p-1.5 rounded-lg hover:bg-white/15 text-white transition"
                    title="Zoom out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-extrabold font-mono text-white min-w-[44px] sm:min-w-[48px] text-center">
                    {zoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFitWidth(false);
                      setZoom((z) => Math.min(200, z + 15));
                    }}
                    className="p-1.5 rounded-lg hover:bg-white/15 text-white transition"
                    title="Zoom in"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFitWidth((prev) => {
                      const next = !prev;
                      if (next) setZoom(100);
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-extrabold shadow-sm transition whitespace-nowrap ${
                    fitWidth
                      ? 'bg-[#f5b418] text-[#0f172a] ring-2 ring-[#facc15]/50'
                      : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{fitWidth ? 'Fit Width: ON' : 'Fit Width'}</span>
                </button>
              </div>
            </div>

            {/* Full-Visibility Paper Frame Area */}
            <div className="flex-1 bg-slate-200/80 p-1.5 sm:p-3 flex justify-center">
              <div
                className="relative bg-white rounded-lg sm:rounded-xl shadow-md border border-slate-300 overflow-hidden w-full h-[calc(100dvh-235px)] sm:h-[calc(100vh-205px)] min-h-[420px] sm:min-h-[640px]"
                style={{
                  maxWidth: fitWidth ? '100%' : '1120px'
                }}
              >
                <iframe
                  key={`${activePaper.id}-${fitWidth ? 'fit' : zoom}`}
                  src={`${resolveAssetUrl(activePaper.file_path)}#toolbar=0&navpanes=0&${
                    fitWidth ? 'view=FitH' : `zoom=${zoom}`
                  }`}
                  title={activePaper.title}
                  className={`w-full h-full border-0 bg-white transition ${
                    securityBlocked ? 'blur-2xl opacity-0' : ''
                  }`}
                />

                {/* Subtle Student Watermark Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.07] select-none flex flex-wrap items-center justify-around gap-16 p-8 -rotate-12"
                >
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span
                      key={idx}
                      className="text-sm sm:text-base font-extrabold tracking-widest text-[#0f1c36] whitespace-nowrap uppercase"
                    >
                      {student.roll_no} • {student.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 2. Exam Instructions & Agreement Page (shown after login, before starting exam)
  if (portalData) {
    const { student, papers, settings } = portalData;
    const isFinal = settings.mode === 'final';
    const isUnlimited = student.final_max_chances === -1;
    const chancesExhausted =
      isFinal && !isUnlimited && student.final_chances_used >= student.final_max_chances;
    const noPapers = !papers || papers.length === 0;
    const timeLimit = settings.sessionTimeLimit || 15;

    return (
      <div
        className="min-h-screen flex flex-col relative overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 92% 90%, #3d0d16 0%, #151e38 42%, #0b152a 100%)'
        }}
      >
        {/* Top Bar */}
        <header className="w-full px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-[#facc15]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.14em] uppercase">
              NATIONAL ONLINE PORTAL 2027
            </span>
          </div>

          <button
            type="button"
            disabled={startingExam}
            onClick={() => {
              setPortalData(null);
              setAgreed(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold backdrop-blur-sm transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 pb-10 pt-2">
          {chancesExhausted || noPapers ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-7 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <h2 className="text-lg font-extrabold text-[#0f172a]">
                {chancesExhausted ? 'Final Mode Chances Exhausted' : 'No Question Paper Available'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {chancesExhausted
                  ? `You have used all ${student.final_max_chances} allowed Final Mode chance(s). Please contact the competition administrator if you need additional chances.`
                  : `No question paper has been published yet for ${student.category_name} in ${settings.mode.toUpperCase()} mode. Please check back shortly.`}
              </p>
            </div>
          ) : (
            <div className="w-full max-w-[540px] rounded-2xl overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.55)] border border-white/25 bg-white">
              {/* Crimson Header */}
              <div
                className="px-6 py-5 flex items-center gap-3.5"
                style={{
                  background: 'linear-gradient(180deg, #8f0000 0%, #6d0000 58%, #520000 100%)'
                }}
              >
                <VedicLogo logoUrl={logoUrl} size="sm" className="shrink-0" />
                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                    Exam Instructions
                  </h1>
                  <p className="text-xs text-amber-200 truncate mt-0.5">
                    {student.name} ({student.roll_no}) • {student.category_name}
                  </p>
                </div>
              </div>

              {/* Instructions Body */}
              <div className="p-6 sm:p-7 space-y-5">
                <ul className="space-y-3.5 text-sm text-slate-700 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-[#8b0000] shrink-0" />
                    <span>
                      Once logged in, <strong>don&apos;t press back button or refresh button.</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-[#8b0000] shrink-0" />
                    <span>
                      On exam page you will have questions and timer running down. You can scroll
                      &amp; navigate to any question.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-[#8b0000] shrink-0" />
                    <span>
                      There will be <strong>Finish &amp; Exit</strong> button, where you can submit
                      test. Or automatically your question paper will get closed after timer runs
                      down.
                    </span>
                  </li>
                </ul>

                {/* Time Limit Highlight Box */}
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-2.5 text-sm font-bold text-[#854d0e]">
                  <Clock className="w-4 h-4 text-[#ca8a04] shrink-0" />
                  <span>Time limit will be {timeLimit} mins.</span>
                </div>

                {/* Agreement Checkbox */}
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreed}
                    disabled={startingExam}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#0f1c36] focus:ring-[#0f1c36]"
                  />
                  <span className="text-xs sm:text-sm font-semibold text-slate-700">
                    I have read and agree to all the instructions above.
                  </span>
                </label>

                {/* Start Exam Button */}
                <button
                  type="button"
                  disabled={!agreed || startingExam}
                  onClick={handleAgreeAndStart}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#0f1c36] via-[#162a54] to-[#1e3a8a] hover:opacity-95 disabled:opacity-45 text-[#facc15] font-bold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
                >
                  {startingExam ? (
                    <>
                      <CircularLoader size="sm" className="text-[#facc15]" />
                      <span>Starting Exam...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>I Agree &amp; Open Question Paper</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // 3. Student Login Screen (Screenshot 1)
  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 92% 90%, #3d0d16 0%, #151e38 42%, #0b152a 100%)'
      }}
    >
      {/* Top Bar */}
      <header className="w-full px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 text-[#facc15]">
          <Sparkles className="w-4 h-4" />
          <span className="text-xs font-extrabold tracking-[0.14em] uppercase">
            NATIONAL ONLINE PORTAL 2027
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold backdrop-blur-sm transition"
        >
          <Shield className="w-3.5 h-3.5 text-[#facc15]" />
          <span>Admin Login</span>
        </button>
      </header>

      {/* Centered Login Card */}
      <main className="flex-1 flex items-center justify-center px-4 pb-10 pt-2">
        <div className="w-full max-w-[430px] rounded-2xl overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.55)] border border-white/25 bg-white">
          {/* Crimson Banner */}
          <div
            className="px-7 pt-7 pb-6 text-center flex flex-col items-center"
            style={{
              background: 'linear-gradient(180deg, #8f0000 0%, #6d0000 58%, #520000 100%)'
            }}
          >
            <VedicLogo logoUrl={logoUrl} size="md" className="mb-3.5" />

            <h1 className="text-lg sm:text-[19px] font-extrabold text-white leading-snug tracking-tight">
              Vedic mathematics National level online competition 2027
            </h1>

            <div
              className={`mt-3.5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-extrabold tracking-wider uppercase shadow-sm ${
                mode === 'final'
                  ? 'bg-red-500 text-white'
                  : 'bg-[#f5b418] text-[#0f172a]'
              }`}
            >
              {mode === 'final' ? (
                <>
                  <Award className="w-3.5 h-3.5" />
                  <span>FINAL MODE ACTIVE</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>PRACTICE MODE ACTIVE</span>
                </>
              )}
            </div>
          </div>

          {/* White Form Body */}
          <div className="px-7 py-6">
            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleStudentLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  STUDENT NAME (USERNAME)
                </label>
                <input
                  type="text"
                  value={studentName}
                  disabled={loading}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter Student Name"
                  required
                  autoComplete="off"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#eab308]/30 focus:border-[#eab308] transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  ROLL NO (PASSWORD)
                </label>
                <div className="relative">
                  <input
                    type={showRollNo ? 'text' : 'password'}
                    value={rollNo}
                    disabled={loading}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="Enter Roll No"
                    required
                    autoComplete="new-password"
                    className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#eab308]/30 focus:border-[#eab308] transition"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowRollNo((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                    aria-label={showRollNo ? 'Hide Roll No' : 'Show Roll No'}
                  >
                    {showRollNo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0f1c36] via-[#162a54] to-[#1e3a8a] hover:opacity-95 disabled:opacity-60 text-[#facc15] font-bold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <CircularLoader size="sm" className="text-[#facc15]" />
                    <span>Opening Question Paper...</span>
                  </>
                ) : (
                  <span>Login &amp; Open Question Paper</span>
                )}
              </button>
            </form>

            {/* Footer Info */}
            <div className="mt-5 pt-4 border-t border-slate-100 text-center space-y-1.5">
              {(formattedCompetitionDate || formattedCompetitionTime) && (
                <div className="space-y-1">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8b0000]">
                    Competition on
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    {formattedCompetitionDate && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#eab308]" />
                        Date: <strong className="text-[#0f172a]">{formattedCompetitionDate}</strong>
                      </span>
                    )}
                    {formattedCompetitionTime && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#eab308]" />
                        Time: <strong className="text-[#0f172a]">{formattedCompetitionTime}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-400">
                Enter your registered Student Name &amp; Roll No to begin
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
