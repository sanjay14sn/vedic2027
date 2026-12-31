const TOKEN_KEY = 'vm2027_admin_token';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://vedic2027.idealplayabacusindia.com'
).replace(/\/+$/, '');

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^(https?:|data:|blob:)/i.test(assetPath)) return assetPath;
  const cleanPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${API_BASE_URL}${cleanPath}`;
}

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getAdminToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const fullUrl = /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url}`;
  const res = await fetch(fullUrl, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const data = await res.json().catch(() => ({}));
      if (data.error) message = data.error;
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res;
}

export const api = {
  // Public
  getPublicConfig: () => request('/api/public/config'),

  // Admin Auth
  adminLogin: (username, password) =>
    request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    }),
  adminMe: () => request('/api/admin/me'),

  // Settings & Logo
  getSettings: () => request('/api/admin/settings'),
  updateSettings: (payload) =>
    request('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  uploadLogo: (file) => {
    const fd = new FormData();
    fd.append('logo', file);
    return request('/api/admin/logo', { method: 'POST', body: fd });
  },
  resetLogo: () => request('/api/admin/logo', { method: 'DELETE' }),

  // Categories
  getCategories: () => request('/api/admin/categories'),
  createCategory: (name, category_type) =>
    request('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name, category_type })
    }),
  renameCategory: (id, name, category_type) =>
    request(`/api/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, category_type })
    }),
  deleteCategory: (id) =>
    request(`/api/admin/categories/${id}`, { method: 'DELETE' }),

  // Papers
  getPapers: () => request('/api/admin/papers'),
  createPaper: ({ title, mode, category_name, pdfFile }) => {
    const fd = new FormData();
    fd.append('title', title);
    fd.append('mode', mode);
    fd.append('category_name', category_name);
    if (pdfFile) fd.append('pdf', pdfFile);
    return request('/api/admin/papers', { method: 'POST', body: fd });
  },
  activatePaper: (id) =>
    request(`/api/admin/papers/${id}/activate`, { method: 'PATCH' }),
  deletePaper: (id) =>
    request(`/api/admin/papers/${id}`, { method: 'DELETE' }),

  // Students
  getStudents: ({ search = '', category = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'all') params.set('category', category);
    const qs = params.toString();
    return request(`/api/admin/students${qs ? `?${qs}` : ''}`);
  },
  createStudent: (payload) =>
    request('/api/admin/students', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateStudent: (id, payload) =>
    request(`/api/admin/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  updateStudentChances: (id, payload) =>
    request(`/api/admin/students/${id}/chances`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  deleteStudent: (id) =>
    request(`/api/admin/students/${id}`, { method: 'DELETE' }),
  bulkDeleteStudents: (ids) =>
    request('/api/admin/students/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    }),
  clearAllStudents: () =>
    request('/api/admin/students', { method: 'DELETE' }),
  importStudentsExcel: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/api/admin/students/import', { method: 'POST', body: fd });
  },
  downloadStudentsTemplate: async () => {
    const res = await request('/api/admin/students/template');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Students_Import_Template_2027.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Attendance
  getAttendance: () => request('/api/admin/attendance'),
  deleteAttendance: (id) =>
    request(`/api/admin/attendance/${id}`, { method: 'DELETE' }),
  bulkDeleteAttendance: (ids) =>
    request('/api/admin/attendance/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    }),
  clearAllAttendance: () =>
    request('/api/admin/attendance', { method: 'DELETE' }),
  downloadAttendanceExcel: async () => {
    const res = await request('/api/admin/attendance/export');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Vedic_Math_Attendance_2027.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Student Portal
  studentLogin: (studentName, rollNo) =>
    request('/api/student/login', {
      method: 'POST',
      body: JSON.stringify({ studentName, rollNo })
    }),
  startStudentSession: (rollNo, paperId) =>
    request('/api/student/session/start', {
      method: 'POST',
      body: JSON.stringify({ rollNo, paperId })
    }),
  recordStudentWarning: (sessionId) =>
    request('/api/student/session/warning', {
      method: 'POST',
      body: JSON.stringify({ sessionId })
    }),
  finishStudentSession: (sessionId, status = 'Completed', warnings = 0) =>
    request('/api/student/session/finish', {
      method: 'POST',
      body: JSON.stringify({ sessionId, status, warnings })
    })
};

