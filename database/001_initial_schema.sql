CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Administradores
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'operator', 'viewer')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Sessões administrativas / controle de revogação de JWT
CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_jti VARCHAR(128) NOT NULL UNIQUE,
  ip_address VARCHAR(64),
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Usuários (anunciantes parceiros / contatos operacionais)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  company_name VARCHAR(160),
  website_url TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Campanhas
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  advertiser_name VARCHAR(160) NOT NULL,
  advertiser_website TEXT NOT NULL,
  advertiser_description TEXT NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'approved', 'paused', 'completed', 'rejected')),
  budget_cents BIGINT NOT NULL DEFAULT 0 CHECK (budget_cents >= 0),
  daily_limit_views INTEGER CHECK (daily_limit_views IS NULL OR daily_limit_views > 0),
  priority INTEGER NOT NULL DEFAULT 1,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  approved_by UUID REFERENCES admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Anúncios (criativos de campanhas próprias)
CREATE TABLE IF NOT EXISTS ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  format VARCHAR(48) NOT NULL CHECK (format IN ('video', 'banner', 'featured_card')),
  media_url TEXT NOT NULL,
  thumbnail_url TEXT,
  destination_url TEXT NOT NULL,
  cta_label VARCHAR(80) NOT NULL DEFAULT 'Visitar Anunciante',
  duration_seconds INTEGER NOT NULL DEFAULT 15 CHECK (duration_seconds >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Espaços publicitários (ADVIEW + Monetag)
CREATE TABLE IF NOT EXISTS ad_spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  source VARCHAR(32) NOT NULL CHECK (source IN ('own_campaign', 'monetag')),
  format VARCHAR(48) NOT NULL,
  placement VARCHAR(48) NOT NULL CHECK (placement IN ('hero_video', 'grid_top', 'grid_middle', 'sidebar', 'footer_banner', 'global_head', 'global_body', 'direct_link')),
  monetag_zone_id VARCHAR(80),
  monetag_script_html TEXT,
  monetag_direct_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  last_verified_at TIMESTAMPTZ,
  verification_status VARCHAR(32) NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified', 'error')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Visualizações válidas e cliques legítimos
CREATE TABLE IF NOT EXISTS valid_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id UUID REFERENCES ads(id) ON DELETE SET NULL,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  ad_space_id UUID REFERENCES ad_spaces(id) ON DELETE SET NULL,
  event_type VARCHAR(24) NOT NULL CHECK (event_type IN ('impression', 'video_start', 'video_complete', 'click')),
  visitor_hash VARCHAR(128) NOT NULL,
  ip_hash VARCHAR(128) NOT NULL,
  user_agent TEXT NOT NULL DEFAULT '',
  page_path VARCHAR(255) NOT NULL DEFAULT '/',
  is_valid BOOLEAN NOT NULL DEFAULT TRUE,
  ivt_reason VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Agentes operacionais (100 agentes)
CREATE TABLE IF NOT EXISTS agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(16) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(64) NOT NULL CHECK (role IN (
    'Health Check',
    'Route Tester',
    'Campaign Auditor',
    'Error Detector',
    'Report Analyzer',
    'Data Organizer',
    'SLA Monitor',
    'Integration Verifier',
    'IVT Auditor'
  )),
  status VARCHAR(24) NOT NULL DEFAULT 'waiting' CHECK (status IN ('running', 'waiting', 'paused', 'error')),
  current_task TEXT,
  interval_seconds INTEGER NOT NULL DEFAULT 60 CHECK (interval_seconds >= 10),
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ DEFAULT NOW(),
  total_tasks_executed BIGINT NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  last_result_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Tarefas dos agentes (fila persistente e histórico)
CREATE TABLE IF NOT EXISTS agent_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  task_name VARCHAR(180) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed', 'recovered')),
  trigger_type VARCHAR(24) NOT NULL DEFAULT 'scheduled' CHECK (trigger_type IN ('scheduled', 'manual', 'recovery')),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  duration_ms INTEGER,
  result_payload JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Logs do sistema
CREATE TABLE IF NOT EXISTS system_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level VARCHAR(24) NOT NULL CHECK (level IN ('info', 'warn', 'error', 'security')),
  source VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Alertas operacionais
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  severity VARCHAR(24) NOT NULL DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'critical')),
  status VARCHAR(24) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  source VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 12. Transações financeiras (sem valores fictícios)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source VARCHAR(32) NOT NULL CHECK (source IN ('monetag', 'own_campaign', 'payout', 'adjustment')),
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  reference_code VARCHAR(120),
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  amount_cents BIGINT NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'BRL',
  description TEXT NOT NULL,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Configurações gerais do sistema
CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(120) PRIMARY KEY,
  value_json JSONB NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES admins(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Integrações (Monetag e futuros provedores autorizados)
CREATE TABLE IF NOT EXISTS integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider VARCHAR(64) NOT NULL UNIQUE,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  secret_encrypted TEXT,
  last_verification_check_at TIMESTAMPTZ,
  last_verification_ok BOOLEAN NOT NULL DEFAULT FALSE,
  last_verification_message TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Relatórios oficiais Monetag (inseridos manualmente ou sincronizados via endpoint oficial configurado)
CREATE TABLE IF NOT EXISTS monetag_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date DATE NOT NULL,
  zone_id VARCHAR(80),
  format VARCHAR(64) NOT NULL,
  impressions BIGINT NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  clicks BIGINT NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  revenue_cents BIGINT NOT NULL DEFAULT 0 CHECK (revenue_cents >= 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'USD',
  source_note TEXT NOT NULL DEFAULT 'Registro manual a partir do painel oficial Monetag',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Mensagens da página de contato do ADVIEW
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Heartbeat do Worker independente
CREATE TABLE IF NOT EXISTS worker_heartbeats (
  worker_id VARCHAR(100) PRIMARY KEY,
  status VARCHAR(24) NOT NULL DEFAULT 'online',
  active_concurrency INTEGER NOT NULL DEFAULT 0,
  max_concurrency INTEGER NOT NULL DEFAULT 5,
  tasks_last_minute INTEGER NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB
);

-- Índices para consultas rápidas
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_ads_campaign_active ON ads(campaign_id, is_active);
CREATE INDEX IF NOT EXISTS idx_valid_views_created_at ON valid_views(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_valid_views_campaign ON valid_views(campaign_id, event_type, is_valid);
CREATE INDEX IF NOT EXISTS idx_valid_views_ip_recent ON valid_views(ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agents_status_next_run ON agents(status, next_run_at);
CREATE INDEX IF NOT EXISTS idx_agent_tasks_agent_created ON agent_tasks(agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_tasks_status ON agent_tasks(status);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_level ON system_logs(created_at DESC, level);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status, severity);
CREATE INDEX IF NOT EXISTS idx_transactions_source_status ON transactions(source, status, created_at DESC);
