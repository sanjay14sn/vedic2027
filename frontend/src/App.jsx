import React, { useState, useEffect, useCallback } from 'react';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import StudentPortal from './pages/StudentPortal';
import Toast from './components/Toast';
import { api, getAdminToken, setAdminToken } from './api';

export default function App() {
  const [view, setView] = useState(() => {
    if (window.location.hash === '#admin') {
      return getAdminToken() ? 'admin-dashboard' : 'admin-login';
    }
    return getAdminToken() ? 'admin-dashboard' : 'student';
  });
  const [publicConfig, setPublicConfig] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadPublicConfig = useCallback(async () => {
    try {
      const cfg = await api.getPublicConfig();
      setPublicConfig(cfg);
    } catch {
      // backend may still be starting
    }
  }, []);

  useEffect(() => {
    loadPublicConfig();
  }, [loadPublicConfig]);

  useEffect(() => {
    if (view === 'admin-dashboard' && getAdminToken()) {
      api.adminMe().catch(() => {
        setAdminToken(null);
        setView('admin-login');
      });
    }
  }, [view]);

  const handleAdminLogout = useCallback(() => {
    setAdminToken(null);
    setView('admin-login');
    showToast('Signed out of Admin Dashboard');
  }, [showToast]);

  const handleLogoChange = useCallback((newLogoUrl) => {
    setPublicConfig((prev) => (prev ? { ...prev, logoUrl: newLogoUrl } : prev));
  }, []);

  return (
    <>
      {view === 'admin-login' && (
        <AdminLogin
          logoUrl={publicConfig?.logoUrl}
          onLoginSuccess={() => {
            setView('admin-dashboard');
            showToast('Welcome to Admin Dashboard');
          }}
          onBackToStudent={() => {
            loadPublicConfig();
            setView('student');
          }}
        />
      )}

      {view === 'admin-dashboard' && (
        <AdminDashboard
          onLogout={handleAdminLogout}
          onLogoChange={handleLogoChange}
          onToast={showToast}
        />
      )}

      {view === 'student' && (
        <StudentPortal
          publicConfig={publicConfig}
          onOpenAdmin={() => setView(getAdminToken() ? 'admin-dashboard' : 'admin-login')}
          onToast={showToast}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

