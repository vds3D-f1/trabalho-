import { extractMonetagMetaContent, isValidHttpUrl, type AgentRecord } from '@adflow/shared';
import { query } from '../config/database.js';
import { env } from '../config/env.js';
import { logWorker, raiseAlertIfNotOpen } from '../utils/logger.js';

export interface AgentExecutionResult {
  summary: string;
  payload: Record<string, unknown>;
}

async function safeFetch(url: string, timeoutMs = 5000): Promise<{ ok: boolean; status: number | null; latencyMs: number; bodyText?: string }> {
  const started = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { 'User-Agent': 'ADFLOW-Operational-Agent/1.0' }
    });
    clearTimeout(timer);
    const bodyText = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      latencyMs: Date.now() - started,
      bodyText
    };
  } catch {
    return {
      ok: false,
      status: null,
      latencyMs: Date.now() - started
    };
  }
}

function getAgentNumericIndex(code: string): number {
  const num = Number(code.replace(/[^0-9]/g, ''));
  return Number.isFinite(num) ? num : 1;
}

async function runHealthCheck(agent: AgentRecord): Promise<AgentExecutionResult> {
  const idx = getAgentNumericIndex(agent.code) % 4;
  const started = Date.now();

  if (idx === 0) {
    await query('SELECT 1 AS alive');
    const latencyMs = Date.now() - started;
    return {
      summary: `PostgreSQL saudável (${latencyMs}ms)`,
      payload: { target: 'postgresql', ok: true, latencyMs }
    };
  }

  if (idx === 1) {
    const probe = await safeFetch(`${env.API_PUBLIC_URL.replace(/\/+$/, '')}/api/health`);
    if (!probe.ok) {
      await raiseAlertIfNotOpen(
        'Backend API indisponível no Health Check',
        `Agente ${agent.code} detectou falha em /api/health (status=${probe.status ?? 'timeout'}).`,
        'critical',
        agent.code
      );
    }
    return {
      summary: `Backend /api/health status=${probe.status ?? 'erro'} (${probe.latencyMs}ms)`,
      payload: { target: 'backend_health', ok: probe.ok, status: probe.status, latencyMs: probe.latencyMs }
    };
  }

  if (idx === 2) {
    const probe = await safeFetch(env.ADVIEW_URL);
    if (!probe.ok) {
      await raiseAlertIfNotOpen(
        'Site público ADVIEW inacessível',
        `Agente ${agent.code} detectou indisponibilidade no ADVIEW (${env.ADVIEW_URL}).`,
        'critical',
        agent.code
      );
    }
    return {
      summary: `ADVIEW HTTP status=${probe.status ?? 'offline'} (${probe.latencyMs}ms)`,
      payload: { target: 'adview_home', ok: probe.ok, status: probe.status, latencyMs: probe.latencyMs }
    };
  }

  const probe = await safeFetch(env.ADFLOW_URL);
  return {
    summary: `ADFLOW HTTP status=${probe.status ?? 'offline'} (${probe.latencyMs}ms)`,
    payload: { target: 'adflow_home', ok: probe.ok, status: probe.status, latencyMs: probe.latencyMs }
  };
}

async function runRouteTester(agent: AgentRecord): Promise<AgentExecutionResult> {
  const apiBase = env.API_PUBLIC_URL.replace(/\/+$/, '');
  const adviewBase = env.ADVIEW_URL.replace(/\/+$/, '');
  const routes = [
    { name: 'API Health', url: `${apiBase}/api/health`, expectStatus: 200 },
    { name: 'API Public ADVIEW', url: `${apiBase}/api/public/adview`, expectStatus: 200 },
    { name: 'API Auth Guard', url: `${apiBase}/api/auth/me`, expectStatus: 401 },
    { name: 'ADVIEW Privacidade', url: `${adviewBase}/privacidade`, expectStatus: 200 },
    { name: 'ADVIEW Cookies', url: `${adviewBase}/cookies`, expectStatus: 200 },
    { name: 'ADVIEW Termos', url: `${adviewBase}/termos`, expectStatus: 200 }
  ];

  const target = routes[getAgentNumericIndex(agent.code) % routes.length]!;
  const res = await safeFetch(target.url);
  const passed = res.status === target.expectStatus;

  if (!passed && target.expectStatus === 401) {
    await raiseAlertIfNotOpen(
      'Falha na proteção de autenticação da API',
      `Rota ${target.url} retornou ${res.status ?? 'erro'} em vez de 401.`,
      'critical',
      agent.code
    );
  }

  return {
    summary: `Rota [${target.name}] retornou ${res.status ?? 'timeout'} em ${res.latencyMs}ms`,
    payload: { route: target.name, url: target.url, expected: target.expectStatus, actual: res.status, passed, latencyMs: res.latencyMs }
  };
}

async function runCampaignAuditor(agent: AgentRecord): Promise<AgentExecutionResult> {
  // Finaliza campanhas expiradas automaticamente
  const expiredRes = await query<{ id: string; title: string }>(
    `UPDATE campaigns
     SET status = 'completed', updated_at = NOW()
     WHERE status = 'approved' AND ends_at IS NOT NULL AND ends_at < NOW()
     RETURNING id, title`
  );

  // Verifica campanhas aprovadas sem anúncios ativos
  const emptyCampaignsRes = await query<{ id: string; title: string }>(
    `SELECT c.id, c.title
     FROM campaigns c
     WHERE c.status = 'approved'
       AND NOT EXISTS (SELECT 1 FROM ads a WHERE a.campaign_id = c.id AND a.is_active = TRUE)`
  );

  // Valida URLs de destino de anúncios ativos
  const activeAdsRes = await query<{ id: string; title: string; destination_url: string }>(
    `SELECT id, title, destination_url FROM ads WHERE is_active = TRUE LIMIT 100`
  );
  const invalidUrls = activeAdsRes.rows.filter((a) => !isValidHttpUrl(a.destination_url));

  if (invalidUrls.length > 0) {
    await raiseAlertIfNotOpen(
      'Anúncios com URL de destino inválida',
      `${invalidUrls.length} anúncio(s) ativo(s) possuem URL inválida.`,
      'warning',
      agent.code
    );
  }

  return {
    summary: `Auditoria concluída: ${expiredRes.rowCount ?? 0} expiradas encerradas, ${emptyCampaignsRes.rowCount ?? 0} sem criativos ativos, ${invalidUrls.length} URLs inválidas`,
    payload: {
      expiredClosed: expiredRes.rowCount ?? 0,
      approvedWithoutActiveAds: emptyCampaignsRes.rowCount ?? 0,
      invalidDestinationUrls: invalidUrls.length
    }
  };
}

async function runErrorDetector(agent: AgentRecord): Promise<AgentExecutionResult> {
  const errRes = await query<{ errors_15m: string; security_15m: string; failed_tasks_15m: string }>(
    `SELECT
       (SELECT COUNT(*)::text FROM system_logs WHERE level = 'error' AND created_at >= NOW() - INTERVAL '15 minutes') AS errors_15m,
       (SELECT COUNT(*)::text FROM system_logs WHERE level = 'security' AND created_at >= NOW() - INTERVAL '15 minutes') AS security_15m,
       (SELECT COUNT(*)::text FROM agent_tasks WHERE status = 'failed' AND created_at >= NOW() - INTERVAL '15 minutes') AS failed_tasks_15m`
  );

  const errors15m = Number(errRes.rows[0]?.errors_15m ?? 0);
  const security15m = Number(errRes.rows[0]?.security_15m ?? 0);
  const failedTasks15m = Number(errRes.rows[0]?.failed_tasks_15m ?? 0);

  if (errors15m >= 10) {
    await raiseAlertIfNotOpen(
      'Pico de erros de sistema nos últimos 15 minutos',
      `Foram registrados ${errors15m} logs de erro nos últimos 15 minutos.`,
      'warning',
      agent.code
    );
  }

  return {
    summary: `Últimos 15m: ${errors15m} erros de sistema, ${security15m} eventos de segurança, ${failedTasks15m} tarefas falhas`,
    payload: { errors15m, security15m, failedTasks15m }
  };
}

async function runReportAnalyzer(_agent: AgentRecord): Promise<AgentExecutionResult> {
  const statsRes = await query<{
    impressions_24h: string;
    clicks_24h: string;
    video_completes_24h: string;
    monetag_reports_count: string;
  }>(
    `SELECT
       (SELECT COUNT(*)::text FROM valid_views WHERE is_valid = TRUE AND event_type = 'impression' AND created_at >= NOW() - INTERVAL '24 hours') AS impressions_24h,
       (SELECT COUNT(*)::text FROM valid_views WHERE is_valid = TRUE AND event_type = 'click' AND created_at >= NOW() - INTERVAL '24 hours') AS clicks_24h,
       (SELECT COUNT(*)::text FROM valid_views WHERE is_valid = TRUE AND event_type = 'video_complete' AND created_at >= NOW() - INTERVAL '24 hours') AS video_completes_24h,
       (SELECT COUNT(*)::text FROM monetag_reports WHERE report_date >= CURRENT_DATE - 7) AS monetag_reports_count`
  );

  const impressions = Number(statsRes.rows[0]?.impressions_24h ?? 0);
  const clicks = Number(statsRes.rows[0]?.clicks_24h ?? 0);
  const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;

  return {
    summary: `24h: ${impressions} impressões válidas, ${clicks} cliques (CTR ${ctr}%), ${statsRes.rows[0]?.monetag_reports_count ?? 0} registros Monetag (7d)`,
    payload: {
      impressions24h: impressions,
      clicks24h: clicks,
      ctrPercent: ctr,
      videoCompletes24h: Number(statsRes.rows[0]?.video_completes_24h ?? 0)
    }
  };
}

async function runDataOrganizer(_agent: AgentRecord): Promise<AgentExecutionResult> {
  const expiredSessions = await query(
    `DELETE FROM admin_sessions WHERE expires_at < NOW() - INTERVAL '2 days' OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '7 days')`
  );
  const prunedTasks = await query(
    `DELETE FROM agent_tasks WHERE status IN ('completed', 'recovered') AND created_at < NOW() - INTERVAL '30 days'`
  );
  const prunedLogs = await query(
    `DELETE FROM system_logs WHERE level = 'info' AND created_at < NOW() - INTERVAL '60 days'`
  );

  return {
    summary: `Organização: ${expiredSessions.rowCount ?? 0} sessões expiradas, ${prunedTasks.rowCount ?? 0} tarefas antigas e ${prunedLogs.rowCount ?? 0} logs informativos limpos`,
    payload: {
      cleanedSessions: expiredSessions.rowCount ?? 0,
      cleanedOldTasks: prunedTasks.rowCount ?? 0,
      cleanedOldInfoLogs: prunedLogs.rowCount ?? 0
    }
  };
}

async function runSlaMonitor(agent: AgentRecord): Promise<AgentExecutionResult> {
  const slaRes = await query<{ total_1h: string; failed_1h: string; avg_ms: string | null }>(
    `SELECT
       COUNT(*)::text AS total_1h,
       COUNT(*) FILTER (WHERE status = 'failed')::text AS failed_1h,
       ROUND(AVG(duration_ms))::text AS avg_ms
     FROM agent_tasks
     WHERE created_at >= NOW() - INTERVAL '1 hour'`
  );
  const total = Number(slaRes.rows[0]?.total_1h ?? 0);
  const failed = Number(slaRes.rows[0]?.failed_1h ?? 0);
  const avgMs = Number(slaRes.rows[0]?.avg_ms ?? 0);
  const successRate = total > 0 ? Number((((total - failed) / total) * 100).toFixed(2)) : 100;

  if (total >= 10 && successRate < 90) {
    await raiseAlertIfNotOpen(
      'Taxa de sucesso do Worker abaixo do SLA (90%)',
      `Taxa atual de sucesso na última hora: ${successRate}% (${failed} falhas de ${total} execuções).`,
      'warning',
      agent.code
    );
  }

  return {
    summary: `SLA 1h: ${successRate}% de sucesso (${total} tarefas, latência média ${avgMs}ms)`,
    payload: { total1h: total, failed1h: failed, successRatePercent: successRate, avgDurationMs: avgMs }
  };
}

async function runIntegrationVerifier(agent: AgentRecord): Promise<AgentExecutionResult> {
  const intRes = await query<{
    is_enabled: boolean;
    config_json: {
      verificationMethod?: string;
      verificationMetaTag?: string;
      swJsContent?: string;
    };
  }>(`SELECT is_enabled, config_json FROM integrations WHERE provider = 'monetag' LIMIT 1`);

  const integ = intRes.rows[0];
  const spacesRes = await query<{
    id: string;
    format: string;
    is_active: boolean;
    monetag_script_html: string | null;
    monetag_direct_url: string | null;
  }>(`SELECT id, format, is_active, monetag_script_html, monetag_direct_url FROM ad_spaces WHERE source = 'monetag'`);

  const activeSpaces = spacesRes.rows.filter((s) => s.is_active);
  const misconfigured = activeSpaces.filter((s) =>
    s.format === 'monetag_direct_link' ? !s.monetag_direct_url?.trim() : !s.monetag_script_html?.trim()
  );

  const metaValid = Boolean(extractMonetagMetaContent(integ?.config_json?.verificationMetaTag ?? ''));
  const swValid = Boolean(integ?.config_json?.swJsContent?.trim());

  if (integ?.is_enabled && misconfigured.length > 0) {
    await raiseAlertIfNotOpen(
      'Espaço Monetag ativo sem código oficial',
      `${misconfigured.length} espaço(s) Monetag ativo(s) não possuem script oficial ou Direct Link cadastrado.`,
      'warning',
      agent.code
    );
  }

  return {
    summary: `Monetag habilitada=${Boolean(integ?.is_enabled)}, metaValid=${metaValid}, swValid=${swValid}, espaços ativos=${activeSpaces.length}`,
    payload: {
      monetagEnabled: Boolean(integ?.is_enabled),
      metaValid,
      swValid,
      activeMonetagSpaces: activeSpaces.length,
      misconfiguredSpaces: misconfigured.length
    }
  };
}

async function runIvtAuditor(agent: AgentRecord): Promise<AgentExecutionResult> {
  const ivtRes = await query<{ total_1h: string; invalid_1h: string; top_ip_count: string }>(
    `SELECT
       COUNT(*)::text AS total_1h,
       COUNT(*) FILTER (WHERE is_valid = FALSE)::text AS invalid_1h,
       COALESCE((
         SELECT MAX(cnt)::text FROM (
           SELECT COUNT(*) AS cnt
           FROM valid_views
           WHERE created_at >= NOW() - INTERVAL '1 hour'
           GROUP BY ip_hash
         ) sub
       ), '0') AS top_ip_count`
  );

  const total = Number(ivtRes.rows[0]?.total_1h ?? 0);
  const invalid = Number(ivtRes.rows[0]?.invalid_1h ?? 0);
  const topIpCount = Number(ivtRes.rows[0]?.top_ip_count ?? 0);
  const invalidRatio = total > 0 ? Number(((invalid / total) * 100).toFixed(2)) : 0;

  if (total >= 20 && invalidRatio > 35) {
    await logWorker('security', agent.code, `Alta proporção de IVT detectada na última hora: ${invalidRatio}%`, {
      total,
      invalid,
      topIpCount
    });
    await raiseAlertIfNotOpen(
      'Proporção elevada de tráfego inválido (IVT)',
      `${invalidRatio}% dos eventos na última hora (${invalid} de ${total}) foram classificados como IVT.`,
      'warning',
      agent.code
    );
  }

  return {
    summary: `Auditoria IVT 1h: ${total} eventos, ${invalid} bloqueados (${invalidRatio}%), pico IP=${topIpCount}`,
    payload: { total1h: total, invalid1h: invalid, invalidRatioPercent: invalidRatio, topIpCount }
  };
}

export async function executeAgentRoleTask(agent: AgentRecord): Promise<AgentExecutionResult> {
  switch (agent.role) {
    case 'Health Check':
      return runHealthCheck(agent);
    case 'Route Tester':
      return runRouteTester(agent);
    case 'Campaign Auditor':
      return runCampaignAuditor(agent);
    case 'Error Detector':
      return runErrorDetector(agent);
    case 'Report Analyzer':
      return runReportAnalyzer(agent);
    case 'Data Organizer':
      return runDataOrganizer(agent);
    case 'SLA Monitor':
      return runSlaMonitor(agent);
    case 'Integration Verifier':
      return runIntegrationVerifier(agent);
    case 'IVT Auditor':
      return runIvtAuditor(agent);
    default:
      throw new Error(`Função de agente desconhecida: ${String(agent.role)}`);
  }
}
