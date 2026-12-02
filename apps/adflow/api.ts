import type {
  AdItem,
  AdSpace,
  AdminUser,
  AgentRecord,
  AgentTaskRecord,
  AlertRecord,
  Campaign,
  MonetagIntegrationConfig,
  MonetagReportEntry,
  SystemLogRecord,
  TransactionRecord
} from '@adflow/shared';

export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
export const ADVIEW_PUBLIC_URL = (import.meta.env.VITE_ADVIEW_URL || 'http://localhost:5173').replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'adflow_admin_jwt';

export function getStoredToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers
  });

  if (response.status === 401 && path !== '/api/auth/login') {
    setStoredToken(null);
  }

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Erro HTTP ${response.status}`);
  }
  return data;
}

export interface OverviewResponse {
  services: {
    adview: { url: string; online: boolean; statusCode: number | null; latencyMs: number };
    backend: { online: boolean; uptimeSeconds: number };
    database: { ok: boolean; latencyMs: number; error?: string };
    worker: {
      online: boolean;
      heartbeat: {
        worker_id: string;
        active_concurrency: number;
        max_concurrency: number;
        tasks_last_minute: number;
        last_seen_at: string;
      } | null;
    };
  };
  agents: { total: number; running: number; waiting: number; paused: number; error: number };
  campaigns: { total: number; approved: number; paused: number; draft: number };
  spaces: { configured: number; active: number };
  open_alerts: number;
  recent_errors: SystemLogRecord[];
  telemetry_7d: { valid_impressions: number; valid_clicks: number; ivt_blocked: number };
}

export interface ReportsSummaryResponse {
  days: number;
  internal_daily: Array<{
    day: string;
    valid_impressions: number;
    video_starts: number;
    video_completes: number;
    valid_clicks: number;
    ivt_blocked: number;
  }>;
  campaign_breakdown: Array<{
    id: string;
    title: string;
    advertiser_name: string;
    status: string;
    impressions: number;
    clicks: number;
  }>;
  monetag_official_daily: Array<{
    day: string;
    impressions: number;
    clicks: number;
    revenue_cents: number;
    currency: string;
  }>;
}

export interface FinancialSummaryResponse {
  summary: {
    monetag_confirmed_cents: number;
    monetag_pending_cents: number;
    monetag_reported_panel_cents: number;
    monetag_reported_currency: string;
    own_confirmed_cents: number;
    own_pending_cents: number;
    payouts_confirmed_cents: number;
  };
  payment_providers: Record<string, { enabled: boolean; label: string }>;
  transactions: Array<TransactionRecord & { campaign_title?: string | null }>;
}

export const adflowApi = {
  login: (email: string, password: string) =>
    apiRequest<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => apiRequest<{ admin: AdminUser }>('/api/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    }),

  getOverview: () => apiRequest<OverviewResponse>('/api/monitoring/overview'),
  getWorkerTasks: () =>
    apiRequest<{
      tasks: Array<AgentTaskRecord & { agent_code: string; agent_name: string; agent_role: string }>;
      sla_by_role: Array<{ role: string; total_runs: string; failed_runs: string; avg_duration_ms: string | null }>;
    }>('/api/monitoring/worker-tasks'),

  getCampaigns: () =>
    apiRequest<{
      campaigns: Array<Campaign & { ads_count: number; valid_impressions: number; valid_clicks: number }>;
    }>('/api/campaigns'),
  createCampaign: (body: Record<string, unknown>) =>
    apiRequest<{ campaign: Campaign }>('/api/campaigns', { method: 'POST', body: JSON.stringify(body) }),
  updateCampaignStatus: (id: string, status: Campaign['status']) =>
    apiRequest<{ campaign: Campaign }>(`/api/campaigns/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    }),
  deleteCampaign: (id: string) => apiRequest<{ ok: boolean }>(`/api/campaigns/${id}`, { method: 'DELETE' }),

  getAds: () =>
    apiRequest<{
      ads: Array<
        AdItem & {
          campaign_title: string;
          advertiser_name: string;
          campaign_status: string;
          valid_impressions: number;
          valid_clicks: number;
        }
      >;
    }>('/api/ads'),
  createAd: (body: Record<string, unknown>) =>
    apiRequest<{ ad: AdItem }>('/api/ads', { method: 'POST', body: JSON.stringify(body) }),
  toggleAd: (id: string) => apiRequest<{ ad: AdItem }>(`/api/ads/${id}/toggle`, { method: 'POST' }),
  deleteAd: (id: string) => apiRequest<{ ok: boolean }>(`/api/ads/${id}`, { method: 'DELETE' }),

  getAdSpaces: () => apiRequest<{ spaces: AdSpace[] }>('/api/ad-spaces'),
  createAdSpace: (body: Record<string, unknown>) =>
    apiRequest<{ space: AdSpace }>('/api/ad-spaces', { method: 'POST', body: JSON.stringify(body) }),
  updateAdSpace: (id: string, body: Record<string, unknown>) =>
    apiRequest<{ space: AdSpace }>(`/api/ad-spaces/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  toggleAdSpace: (id: string) => apiRequest<{ space: AdSpace }>(`/api/ad-spaces/${id}/toggle`, { method: 'POST' }),

  getMonetagConfig: () => apiRequest<{ config: MonetagIntegrationConfig; spaces: AdSpace[] }>('/api/monetag/config'),
  updateMonetagConfig: (body: Record<string, unknown>) =>
    apiRequest<{ config: MonetagIntegrationConfig }>('/api/monetag/config', {
      method: 'PUT',
      body: JSON.stringify(body)
    }),
  verifyMonetag: (adviewUrl?: string) =>
    apiRequest<{
      verification: {
        ok: boolean;
        checkedAt: string;
        adviewReachable: boolean;
        metaTagConfigured: boolean;
        metaTagFoundInAdview: boolean;
        swJsConfigured: boolean;
        swJsEndpointOk: boolean;
        activeMonetagSpaces: number;
        spacesWithCode: number;
        summary: string;
      };
    }>('/api/monetag/verify', { method: 'POST', body: JSON.stringify({ adviewUrl }) }),
  getMonetagReports: () => apiRequest<{ reports: MonetagReportEntry[] }>('/api/monetag/reports'),
  createMonetagReport: (body: Record<string, unknown>) =>
    apiRequest<{ report: MonetagReportEntry }>('/api/monetag/reports', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  deleteMonetagReport: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/monetag/reports/${id}`, { method: 'DELETE' }),

  getAgents: (params: { status?: string; role?: string; search?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.role) qs.set('role', params.role);
    if (params.search) qs.set('search', params.search);
    return apiRequest<{
      agents: AgentRecord[];
      summary: { total: number; running: number; waiting: number; paused: number; error: number };
      recent_tasks: Array<AgentTaskRecord & { agent_code: string; agent_name: string; agent_role: string }>;
    }>(`/api/agents?${qs.toString()}`);
  },
  getAgentHistory: (id: string) =>
    apiRequest<{ agent: AgentRecord; tasks: AgentTaskRecord[] }>(`/api/agents/${id}/history`),
  pauseAgent: (id: string) => apiRequest<{ agent: AgentRecord }>(`/api/agents/${id}/pause`, { method: 'POST' }),
  resumeAgent: (id: string) => apiRequest<{ agent: AgentRecord }>(`/api/agents/${id}/resume`, { method: 'POST' }),
  runAgentManual: (id: string) => apiRequest<{ task: AgentTaskRecord }>(`/api/agents/${id}/run`, { method: 'POST' }),
  bulkAgents: (action: 'pause_all' | 'resume_all') =>
    apiRequest<{ ok: boolean }>('/api/agents/bulk-action', { method: 'POST', body: JSON.stringify({ action }) }),

  getReportsSummary: (days = 14) => apiRequest<ReportsSummaryResponse>(`/api/reports/summary?days=${days}`),

  getFinancialSummary: (from = '', to = '') => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return apiRequest<FinancialSummaryResponse>(`/api/financial/summary?${qs.toString()}`);
  },
  createTransaction: (body: Record<string, unknown>) =>
    apiRequest<{ transaction: TransactionRecord }>('/api/financial/transactions', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  updateTransactionStatus: (id: string, status: TransactionRecord['status']) =>
    apiRequest<{ transaction: TransactionRecord }>(`/api/financial/transactions/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    }),

  getAlerts: (status = 'all') => apiRequest<{ alerts: AlertRecord[] }>(`/api/alerts?status=${status}`),
  updateAlertStatus: (id: string, status: AlertRecord['status']) =>
    apiRequest<{ alert: AlertRecord }>(`/api/alerts/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    }),

  getSettings: () =>
    apiRequest<{
      settings: Array<{ key: string; value_json: Record<string, unknown>; description: string; updated_at: string }>;
      contact_messages: Array<{
        id: string;
        name: string;
        email: string;
        subject: string;
        message: string;
        status: string;
        created_at: string;
      }>;
    }>('/api/settings'),
  updateSetting: (key: string, value_json: Record<string, unknown>) =>
    apiRequest<{ setting: unknown }>(`/api/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ value_json })
    }),
  updateContactStatus: (id: string, status: 'new' | 'read' | 'archived') =>
    apiRequest(`/api/settings/contacts/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),

  getAdmins: () =>
    apiRequest<{
      admins: AdminUser[];
      advertisers: Array<{
        id: string;
        name: string;
        email: string;
        company_name: string | null;
        website_url: string | null;
        status: string;
        created_at: string;
      }>;
    }>('/api/admins'),
  createAdmin: (body: Record<string, unknown>) =>
    apiRequest<{ admin: AdminUser }>('/api/admins', { method: 'POST', body: JSON.stringify(body) }),
  toggleAdmin: (id: string) => apiRequest<{ admin: AdminUser }>(`/api/admins/${id}/toggle`, { method: 'POST' }),
  createAdvertiser: (body: Record<string, unknown>) =>
    apiRequest('/api/admins/advertisers', { method: 'POST', body: JSON.stringify(body) }),

  getLogs: (level = 'all', search = '') => {
    const qs = new URLSearchParams({ level, search });
    return apiRequest<{ logs: SystemLogRecord[] }>(`/api/logs?${qs.toString()}`);
  }
};
