import axios from 'axios';
import { useAuthStore } from '@/lib/store';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important: Enable sending cookies with requests
});

/** An error answer to a download arrives as a blob, like the file would. */
export async function readBlobError(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text());
    } catch {
      // The caller falls back to its own words.
    }
  }
  return error;
}

export const getAPIErrorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError(error) ? error.response?.data?.error || fallback : error instanceof Error ? error.message : fallback;

// The API may be on another domain, where this page can't read its cookies. So
// the CSRF token is kept from the sign-in response.
const CSRF_KEY = 'csrf-token';
const readCsrf = () => (typeof window === 'undefined' ? null : window.localStorage.getItem(CSRF_KEY));

export const saveSession = (data?: { user?: Parameters<ReturnType<typeof useAuthStore.getState>['setAuth']>[0]; csrf_token?: string }) => {
  if (data?.csrf_token) window.localStorage.setItem(CSRF_KEY, data.csrf_token);
  if (data?.user) useAuthStore.getState().setAuth(data.user);
};

export const endSession = () => {
  window.localStorage.removeItem(CSRF_KEY);
  useAuthStore.getState().clearAuth();
};

api.interceptors.request.use((config) => {
  if (config.method && !['get', 'head', 'options'].includes(config.method.toLowerCase())) {
    const token = readCsrf();
    if (token) config.headers['X-CSRF-Token'] = token;
  }
  return config;
});

// Several requests can fail at once when a session expires. A refresh token
// works only once, so they all wait for the same refresh.
let refreshing: Promise<void> | null = null;
export const refreshSession = () => {
  refreshing ??= axios
    .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
    .then((response) => saveSession(response.data?.data))
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const expired = error.response?.status === 401 ||
      (error.response?.status === 403 && /CSRF/.test(error.response?.data?.error ?? ''));
    if (typeof window === 'undefined' || !request || !expired || request._retry || request.url?.startsWith('/auth/')) {
      return Promise.reject(error);
    }
    request._retry = true;
    try {
      await refreshSession();
    } catch (refreshError) {
      endSession();
      window.location.href = '/login';
      return Promise.reject(refreshError);
    }
    return api(request);
  }
);

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; first_name: string; last_name: string }) =>
    api.post('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  
  loginMFA: (data: { email: string; password: string; code: string }) =>
    api.post('/auth/login-mfa', data),

  loginBackupCode: (data: { email: string; password: string; backup_code: string }) =>
    api.post('/auth/login-backup-code', data),

  deleteAccount: (proof: { password?: string; ticket?: string; code?: string }) =>
    api.delete('/account', { data: proof }),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }),

  verifyEmail: (token: string) =>
    api.post('/auth/verify-email', { token }),

  resendVerification: () =>
    api.post('/auth/resend-verification'),

  changePassword: (old_password: string, new_password: string) =>
    api.post('/auth/change-password', { old_password, new_password }),
  
  logout: () =>
    api.post('/auth/logout'),
  
  getProfile: () =>
    api.get('/profile'),

  refresh: () =>
    api.post('/auth/refresh'),
};

// Template API
export const templateAPI = {
  list: (params?: { project_id?: string; limit?: number; offset?: number; is_active?: boolean }) =>
    api.get('/templates', { params }),
  
  get: (id: string) =>
    api.get(`/templates/${id}`),
  
  create: (data: unknown) =>
    api.post('/templates', data),
  
  update: (id: string, data: unknown) =>
    api.put(`/templates/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/templates/${id}`),

  /** Fills in a draft. Answers with the email, or with the mistake in it. */
  preview: (data: { subject: string; html_content: string; text_content: string; data: unknown }, signal?: AbortSignal) =>
    api.post('/templates/preview', data, { signal }),

  sendTest: (data: { subject: string; html_content: string; text_content: string; data: unknown; to_email: string; project_id?: string }) =>
    api.post('/templates/send-test', data),

  
  test: (id: string, data: unknown) =>
    api.post(`/templates/${id}/test`, data),
  
  clone: (id: string, name: string) =>
    api.post(`/templates/${id}/clone`, { name }),

  defaults: (category?: string) =>
    api.get('/templates/defaults', { params: category ? { category } : undefined }),
};

// Email API
export const emailAPI = {
  send: (data: unknown) =>
    api.post('/email/send', data),
  
  sendBulk: (data: unknown) =>
    api.post('/email/send-bulk', data),
  
  history: (params?: { limit?: number; offset?: number; status?: string; search?: string }) =>
    api.get('/emails', { params }),
  
  getStatus: (id: string) =>
    api.get(`/emails/${id}`),

  cancel: (id: string) =>
    api.post(`/emails/${id}/cancel`),
};

// Public form endpoints
export const domainAPI = {
  list: () => api.get('/sender-domains'),
  add: (domain: string) => api.post('/sender-domains', { domain }),
  check: (id: string) => api.post(`/sender-domains/${id}/check`),
  delete: (id: string) => api.delete(`/sender-domains/${id}`),
};

export const formAPI = {
  list: () => api.get('/forms'),
  create: (data: unknown) => api.post('/forms', data),
  update: (id: string, data: unknown) => api.put(`/forms/${id}`, data),
  delete: (id: string) => api.delete(`/forms/${id}`),
  addApp: (id: string, data: { kind: string; name: string; address: string }) => api.post(`/forms/${id}/destinations`, data),
  removeApp: (id: string, app: string) => api.delete(`/forms/${id}/destinations/${app}`),
  testApp: (id: string, app: string) => api.post(`/forms/${id}/destinations/${app}/test`),
};

// Messages people sent through forms
type InboxQuery = { form_id?: string; view?: string; search?: string; limit?: number; offset?: number };
export const inboxAPI = {
  list: (params: InboxQuery) => api.get('/submissions', { params }),
  export: (params: InboxQuery) => api.get('/submissions/export', { params, responseType: 'blob' }),
  change: (ids: string[], action: string) => api.patch('/submissions', { ids, action }),
  resend: (id: string) => api.post(`/submissions/${id}/send`),
  forward: (id: string) => api.post(`/submissions/${id}/forward`),
  file: (id: string, file: string) => api.get(`/submissions/${id}/files/${file}`, { responseType: 'blob' }),
  replies: (id: string) => api.get(`/submissions/${id}/replies`),
  reply: (id: string, body: string) => api.post(`/submissions/${id}/replies`, { body }),
};

// For the people who run this server
export const accountsAPI = {
  list: (params: { search?: string; view?: string; limit?: number; offset?: number }) => api.get('/accounts', { params }),
  pause: (id: string, reason: string) => api.post(`/accounts/${id}/pause`, { reason }),
  resume: (id: string) => api.post(`/accounts/${id}/resume`),
  setLimit: (id: string, limit: number | null) => api.put(`/accounts/${id}/limit`, { limit }),
};

export const alertAPI = {
  dismiss: (id: string) => api.post(`/alerts/${id}/dismiss`),
  setEmail: (email: boolean) => api.put('/alerts/settings', { email }),
};

export const apiBaseURL = API_BASE_URL;

// Email Service API
export const emailServiceAPI = {
  list: (params?: { provider?: string; status?: string; limit?: number; offset?: number; project_id?: string }) =>
    api.get('/email-services', { params }),
  
  get: (id: string) =>
    api.get(`/email-services/${id}`),
  
  create: (data: {
    project_id?: string;
    name: string;
    provider: string;
    configuration: Record<string, unknown>;
    from_email: string;
    from_name?: string;
    reply_to_email?: string;
    is_default?: boolean;
  }) =>
    api.post('/email-services', data),
  
  update: (id: string, data: {
    name?: string;
    configuration?: Record<string, unknown>;
    from_email?: string;
    from_name?: string;
    reply_to_email?: string;
    is_default?: boolean;
    status?: string;
    failover_priority?: number;
    max_per_second?: number;
  }) =>
    api.put(`/email-services/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/email-services/${id}`),
  
  test: (id: string, data: { to_email: string }) =>
    api.post(`/email-services/${id}/test`, data),
  
  setDefault: (id: string) =>
    api.post(`/email-services/${id}/default`),

  providers: () =>
    api.get('/email-services/providers'),
};

export const contactsAPI = {
  list: (params?: {
    search?: string;
    source?: string;
    subscribed?: boolean;
    tags?: string;
    limit?: number;
    offset?: number;
  }) => api.get('/contacts', { params }),

  stats: () =>
    api.get('/contacts/stats'),

  create: (data: {
    email: string;
    name?: string;
    phone?: string;
    company?: string;
    source?: string;
    metadata?: Record<string, string>;
    tags?: string[];
  }) => api.post('/contacts', data),

  update: (id: string, data: {
    name?: string;
    phone?: string;
    company?: string;
    metadata?: Record<string, string>;
    tags?: string[];
    is_subscribed?: boolean;
  }) => api.put(`/contacts/${id}`, data),

  delete: (id: string) =>
    api.delete(`/contacts/${id}`),

  import: (data: {
    contacts: Array<{
      email: string;
      name?: string;
      phone?: string;
      company?: string;
      source?: string;
      metadata?: Record<string, string>;
      tags?: string[];
    }>;
    source?: string;
  }) => api.post('/contacts/import', data),

  export: (params?: {
    search?: string;
    source?: string;
    subscribed?: boolean;
    tags?: string;
  }) => api.get('/contacts/export', { params, responseType: 'blob' }),
};

// Analytics API
export const analyticsAPI = {
  getOverview: (days: number) =>
    api.get('/analytics/overview', { params: { days } }),

  // Email tracking analytics
  getEmailAnalytics: (emailId: string) =>
    api.get(`/analytics/email/${emailId}`),
  
  getEmailTrackingEvents: (emailId: string) =>
    api.get(`/analytics/email/${emailId}/events`),
  
  getCampaignAnalytics: (campaignId: string) =>
    api.get(`/analytics/campaign/${campaignId}`),
};

// Project API
export const projectAPI = {
  list: () =>
    api.get('/projects'),
  
  get: (id: string) =>
    api.get(`/projects/${id}`),
  
  getDefault: () =>
    api.get('/projects/default'),
  
  create: (data: {
    name: string;
    description?: string;
    color?: string;
    is_default?: boolean;
  }) =>
    api.post('/projects', data),
  
  update: (id: string, data: {
    name?: string;
    description?: string;
    color?: string;
    is_default?: boolean;
    brand?: unknown;
  }) =>
    api.put(`/projects/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/projects/${id}`),
  
  setDefault: (id: string) =>
    api.post(`/projects/${id}/default`),
};

// Signing in with Google
export const googleAPI = {
  options: () => api.get('/auth/options'),
  signInURL: `${API_BASE_URL}/auth/google`,
  finish: (data: { ticket: string; code: string; backup: boolean }) => api.post('/auth/google/mfa', data),
  status: () => api.get('/google'),
  link: () => api.post('/google/link'),
  gmail: (project_id?: string) => api.post('/google/gmail', { project_id }),
  confirm: () => api.post('/google/confirm'),
  unlink: () => api.delete('/google/link'),
};

// Backups in the customer's own Google Drive
export const backupAPI = {
  status: () => api.get('/backups'),
  connect: () => api.post('/backups/connect'),
  disconnect: () => api.delete('/backups/connect'),
  run: () => api.post('/backups'),
  restore: (id: string) => api.post(`/backups/${id}/restore`),
};

// MFA API
export const mfaAPI = {
  setup: (data: { password: string }) =>
    api.post('/mfa/setup', data),
  
  verifySetup: (data: { code: string }) =>
    api.post('/mfa/verify-setup', data),
  
  disable: (data: { password: string; code: string }) =>
    api.post('/mfa/disable', data),
  
  getStatus: () =>
    api.get('/mfa/status'),
  
  regenerateBackupCodes: (data: { password: string; code: string }) =>
    api.post('/mfa/regenerate-backup-codes', data),
};