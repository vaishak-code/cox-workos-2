// In production (Railway), frontend and backend are on the same domain.
// Empty string = same-origin requests. Only use VITE_API_URL for local dev.
const BASE = import.meta.env.VITE_API_URL || '';

let _token = localStorage.getItem('workos_token');

export function setToken(t) {
  _token = t;
  if (t) localStorage.setItem('workos_token', t);
  else localStorage.removeItem('workos_token');
}

export function getToken() { return _token; }

async function req(method, path, body, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (_token) headers['Authorization'] = `Bearer ${_token}`;
  if (opts.formData) delete headers['Content-Type'];

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: opts.formData ? body : (body ? JSON.stringify(body) : undefined),
  });

  if (res.status === 401) {
    setToken(null);
    window.location.href = '/login';
    return;
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }

  if (res.status === 204) return null;
  return res.json();
}

const get = (path) => req('GET', path);
const post = (path, body) => req('POST', path, body);
const put = (path, body) => req('PUT', path, body);
const del = (path) => req('DELETE', path);
const upload = (path, formData) => req('POST', path, formData, { formData: true });

// ── Auth ──────────────────────────────────────────────────────────────────
export const auth = {
  login: (email, password) => post('/api/auth/login', { email, password }),
  me: () => get('/api/auth/me'),
  register: (data) => post('/api/auth/register', data),
  changePassword: (current, newPassword) => put('/api/auth/change-password', { current, newPassword }),
};

// ── Users ─────────────────────────────────────────────────────────────────
export const users = {
  list: (params = {}) => get(`/api/users?${new URLSearchParams(params)}`),
  get: (id) => get(`/api/users/${id}`),
  update: (id, data) => put(`/api/users/${id}`, data),
  deactivate: (id) => del(`/api/users/${id}`),
  uploadAvatar: (id, file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return upload(`/api/users/${id}/avatar`, fd);
  },
};

// ── Departments ───────────────────────────────────────────────────────────
export const departments = {
  list: () => get('/api/departments'),
  create: (data) => post('/api/departments', data),
};

// ── Tasks ─────────────────────────────────────────────────────────────────
export const tasks = {
  list: (params = {}) => get(`/api/tasks?${new URLSearchParams(params)}`),
  create: (data) => post('/api/tasks', data),
  update: (id, data) => put(`/api/tasks/${id}`, data),
  delete: (id) => del(`/api/tasks/${id}`),
  comments: (id) => get(`/api/tasks/${id}/comments`),
  addComment: (id, body) => post(`/api/tasks/${id}/comments`, { body }),
};

// ── Attendance ────────────────────────────────────────────────────────────
export const attendance = {
  list: (params = {}) => get(`/api/attendance?${new URLSearchParams(params)}`),
  checkIn: () => post('/api/attendance/check-in'),
  checkOut: () => post('/api/attendance/check-out'),
  add: (data) => post('/api/attendance', data),
};

// ── Leave ─────────────────────────────────────────────────────────────────
export const leave = {
  list: () => get('/api/leave'),
  request: (data) => post('/api/leave', data),
  update: (id, status) => put(`/api/leave/${id}`, { status }),
};

// ── Mail ──────────────────────────────────────────────────────────────────
export const mail = {
  inbox: (page = 1) => get(`/api/mail?folder=inbox&page=${page}`),
  sent: (page = 1) => get(`/api/mail?folder=sent&page=${page}`),
  send: (data) => post('/api/mail', data),
  markRead: (id) => put(`/api/mail/${id}/read`),
  star: (id) => put(`/api/mail/${id}/star`),
  trash: (id) => del(`/api/mail/${id}`),
  uploadAttachment: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return upload('/api/mail/attachment', fd);
  },
};

// ── Chat ──────────────────────────────────────────────────────────────────
export const chat = {
  channels: () => get('/api/channels'),
  createChannel: (data) => post('/api/channels', data),
  messages: (channelId, params = {}) => get(`/api/channels/${channelId}/messages?${new URLSearchParams(params)}`),
  send: (channelId, body) => post(`/api/channels/${channelId}/messages`, { body }),
  createDM: (userId) => post('/api/dm', { user_id: userId }),
};

// ── SOPs ──────────────────────────────────────────────────────────────────
export const sops = {
  list: (params = {}) => get(`/api/sops?${new URLSearchParams(params)}`),
  get: (id) => get(`/api/sops/${id}`),
  create: (data) => post('/api/sops', data),
  update: (id, data) => put(`/api/sops/${id}`, data),
  analyze: (id) => post(`/api/sops/${id}/analyze`),
  delete: (id) => del(`/api/sops/${id}`),
};

// ── Files ─────────────────────────────────────────────────────────────────
export const files = {
  list: (folderPath = '/', shared = false) => get(`/api/files?folder_path=${encodeURIComponent(folderPath)}&shared=${shared}`),
  upload: (fileList, folderPath = '/') => {
    const fd = new FormData();
    Array.from(fileList).forEach(f => fd.append('files', f));
    fd.append('folder_path', folderPath);
    return upload('/api/files/upload', fd);
  },
  createFolder: (name, parentPath = '/') => post('/api/files/folder', { name, parent_path: parentPath }),
  delete: (id) => del(`/api/files/${id}`),
  share: (id, data) => put(`/api/files/${id}/share`, data),
};

// ── Vendors ───────────────────────────────────────────────────────────────
export const vendors = {
  list: (params = {}) => get(`/api/vendors?${new URLSearchParams(params)}`),
  get: (id) => get(`/api/vendors/${id}`),
  create: (data) => post('/api/vendors', data),
  update: (id, data) => put(`/api/vendors/${id}`, data),
  delete: (id) => del(`/api/vendors/${id}`),
  addInteraction: (id, data) => post(`/api/vendors/${id}/interactions`, data),
};

// ── Finance ───────────────────────────────────────────────────────────────
export const finance = {
  transactions: (params = {}) => get(`/api/finance/transactions?${new URLSearchParams(params)}`),
  addTransaction: (data) => post('/api/finance/transactions', data),
  invoices: () => get('/api/finance/invoices'),
  createInvoice: (data) => post('/api/finance/invoices', data),
  updateInvoice: (id, data) => put(`/api/finance/invoices/${id}`, data),
  payroll: () => get('/api/finance/payroll'),
  runPayroll: (data) => post('/api/finance/payroll', data),
};

// ── Inventory ─────────────────────────────────────────────────────────────
export const inventory = {
  list: () => get('/api/inventory'),
  create: (data) => post('/api/inventory', data),
  movement: (id, data) => post(`/api/inventory/${id}/movement`, data),
};

// ── Announcements ─────────────────────────────────────────────────────────
export const announcements = {
  list: () => get('/api/announcements'),
  create: (data) => post('/api/announcements', data),
};

// ── Notifications ─────────────────────────────────────────────────────────
export const notifications = {
  list: () => get('/api/notifications'),
  readAll: () => put('/api/notifications/read-all'),
};

// ── Analytics ─────────────────────────────────────────────────────────────
export const analytics = {
  overview: () => get('/api/analytics/overview'),
  employee: (id) => get(`/api/analytics/employee/${id}`),
};
