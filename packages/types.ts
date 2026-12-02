export type AdminRole = 'super_admin' | 'admin' | 'operator' | 'viewer';

export type CampaignStatus = 'draft' | 'pending_review' | 'approved' | 'paused' | 'completed' | 'rejected';

export type AdFormat =
  | 'video'
  | 'banner'
  | 'featured_card'
  | 'monetag_multitag'
  | 'monetag_popunder'
  | 'monetag_push'
  | 'monetag_in_page_push'
  | 'monetag_vignette'
  | 'monetag_interstitial'
  | 'monetag_direct_link';

export type AdSource = 'own_campaign' | 'monetag';

export type AgentRole =
  | 'Health Check'
  | 'Route Tester'
  | 'Campaign Auditor'
  | 'Error Detector'
  | 'Report Analyzer'
  | 'Data Organizer'
  | 'SLA Monitor'
  | 'Integration Verifier'
  | 'IVT Auditor';

export type AgentStatus = 'running' | 'waiting' | 'paused' | 'error';

export type TaskStatus = 'queued' | 'running' | 'completed' | 'failed' | 'recovered';

export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved';

export type LogLevel = 'info' | 'warn' | 'error' | 'security';

export type TransactionSource = 'monetag' | 'own_campaign' | 'payout' | 'adjustment';
export type TransactionStatus = 'pending' | 'confirmed' | 'cancelled';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  title: string;
  advertiser_name: string;
  advertiser_website: string;
  advertiser_description: string;
  status: CampaignStatus;
  budget_cents: number;
  daily_limit_views: number | null;
  priority: number;
  starts_at: string | null;
  ends_at: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdItem {
  id: string;
  campaign_id: string;
  title: string;
  description: string;
  format: AdFormat;
  media_url: string;
  thumbnail_url: string | null;
  destination_url: string;
  cta_label: string;
  duration_seconds: number;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface AdSpace {
  id: string;
  slug: string;
  name: string;
  description: string;
  source: AdSource;
  format: AdFormat;
  placement: 'hero_video' | 'grid_top' | 'grid_middle' | 'sidebar' | 'footer_banner' | 'global_head' | 'global_body' | 'direct_link';
  monetag_zone_id: string | null;
  monetag_script_html: string | null;
  monetag_direct_url: string | null;
  is_active: boolean;
  last_verified_at: string | null;
  verification_status: 'unverified' | 'verified' | 'error';
  created_at: string;
  updated_at: string;
}

export interface MonetagIntegrationConfig {
  id: string;
  provider: 'monetag';
  is_enabled: boolean;
  site_domain: string;
  verification_method: 'meta_tag' | 'sw_file';
  verification_meta_tag: string;
  sw_js_content: string;
  api_endpoint_url: string | null;
  has_api_token: boolean;
  last_verification_check_at: string | null;
  last_verification_ok: boolean;
  last_verification_message: string | null;
  updated_at: string;
}

export interface MonetagReportEntry {
  id: string;
  report_date: string;
  zone_id: string | null;
  format: string;
  impressions: number;
  clicks: number;
  revenue_cents: number;
  currency: string;
  source_note: string;
  created_at: string;
}

export interface AgentRecord {
  id: string;
  code: string;
  name: string;
  role: AgentRole;
  status: AgentStatus;
  current_task: string | null;
  interval_seconds: number;
  last_run_at: string | null;
  next_run_at: string | null;
  total_tasks_executed: number;
  error_count: number;
  last_result_summary: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentTaskRecord {
  id: string;
  agent_id: string;
  task_name: string;
  status: TaskStatus;
  trigger_type: 'scheduled' | 'manual' | 'recovery';
  started_at: string | null;
  finished_at: string | null;
  duration_ms: number | null;
  result_payload: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
}

export interface SystemLogRecord {
  id: string;
  level: LogLevel;
  source: string;
  message: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface AlertRecord {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  status: AlertStatus;
  source: string;
  created_at: string;
  resolved_at: string | null;
}

export interface TransactionRecord {
  id: string;
  source: TransactionSource;
  status: TransactionStatus;
  reference_code: string | null;
  campaign_id: string | null;
  amount_cents: number;
  currency: string;
  description: string;
  confirmed_at: string | null;
  created_at: string;
}

export interface PublicAdviewPayload {
  site_name: string;
  tagline: string;
  monetag: {
    is_enabled: boolean;
    verification_meta_tag: string;
    has_sw_file: boolean;
    spaces: Array<{
      id: string;
      slug: string;
      name: string;
      format: AdFormat;
      placement: AdSpace['placement'];
      monetag_zone_id: string | null;
      monetag_script_html: string | null;
      monetag_direct_url: string | null;
    }>;
  };
  own_campaigns: Array<{
    campaign: Pick<Campaign, 'id' | 'title' | 'advertiser_name' | 'advertiser_website' | 'advertiser_description' | 'priority'>;
    ads: AdItem[];
  }>;
  own_spaces: Array<{
    id: string;
    slug: string;
    name: string;
    placement: AdSpace['placement'];
    format: AdFormat;
  }>;
}
