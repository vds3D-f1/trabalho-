import { Router } from 'express';
import { checkDatabaseHealth, query } from '../config/database.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

export const monitoringRouter = Router();
monitoringRouter.use(requireAuth);

async function probeAdview(): Promise<{ online: boolean; statusCode: number | null; latencyMs: number }> {
  const started = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(env.ADVIEW_URL, { signal: controller.signal });
    clearTimeout(timer);
    return {
      online: response.ok,
      statusCode: response.status,
      latencyMs: Date.now() - started
    };
  } catch {
    return {
      online: false,
      statusCode: null,
      latencyMs: Date.now() - started
    };
  }
}

monitoringRouter.get('/overview', async (_req, res, next) => {
  try {
    const [dbHealth, adviewProbe, workerRes, agentsRes, campaignsRes, spacesRes, errorsRes, statsRes, openAlertsRes] =
      await Promise.all([
        checkDatabaseHealth(),
        probeAdview(),
        query(`SELECT * FROM worker_heartbeats ORDER BY last_seen_at DESC LIMIT 1`),
        query<{ status: string; total: string }>(`SELECT status, COUNT(*)::text AS total FROM agents GROUP BY status`),
        query<{ status: string; total: string }>(`SELECT status, COUNT(*)::text AS total FROM campaigns GROUP BY status`),
        query<{ is_active: boolean; source: string; total: string }>(
          `SELECT is_active, source, COUNT(*)::text AS total FROM ad_spaces GROUP BY is_active, source`
        ),
        query(
          `SELECT id, level, source, message, created_at
           FROM system_logs
           WHERE level IN ('error', 'security')
           ORDER BY created_at DESC
           LIMIT 10`
        ),
        query<{
          valid_impressions_7d: string;
          valid_clicks_7d: string;
          ivt_blocked_7d: string;
        }>(
          `SELECT
             COUNT(*) FILTER (WHERE is_valid = TRUE AND event_type = 'impression')::text AS valid_impressions_7d,
             COUNT(*) FILTER (WHERE is_valid = TRUE AND event_type = 'click')::text AS valid_clicks_7d,
             COUNT(*) FILTER (WHERE is_valid = FALSE)::text AS ivt_blocked_7d
           FROM valid_views
           WHERE created_at >= NOW() - INTERVAL '7 days'`
        ),
        query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM alerts WHERE status = 'open'`)
      ]);

    const workerRow = workerRes.rows[0] ?? null;
    const workerOnline = workerRow
      ? Date.now() - new Date(workerRow.last_seen_at).getTime() < 90_000
      : false;

    const agentsSummary = { total: 0, running: 0, waiting: 0, paused: 0, error: 0 };
    for (const row of agentsRes.rows) {
      const count = Number(row.total);
      agentsSummary.total += count;
      if (row.status === 'running') agentsSummary.running = count;
      if (row.status === 'waiting') agentsSummary.waiting = count;
      if (row.status === 'paused') agentsSummary.paused = count;
      if (row.status === 'error') agentsSummary.error = count;
    }

    const campaignsSummary = { total: 0, approved: 0, paused: 0, draft: 0 };
    for (const row of campaignsRes.rows) {
      const count = Number(row.total);
      campaignsSummary.total += count;
      if (row.status === 'approved') campaignsSummary.approved = count;
      if (row.status === 'paused') campaignsSummary.paused = count;
      if (row.status === 'draft') campaignsSummary.draft = count;
    }

    let configuredSpaces = 0;
    let activeSpaces = 0;
    for (const row of spacesRes.rows) {
      const count = Number(row.total);
      configuredSpaces += count;
      if (row.is_active) activeSpaces += count;
    }

    res.json({
      services: {
        adview: { url: env.ADVIEW_URL, ...adviewProbe },
        backend: { online: true, uptimeSeconds: Math.floor(process.uptime()) },
        database: dbHealth,
        worker: {
          online: workerOnline,
          heartbeat: workerRow
        }
      },
      agents: agentsSummary,
      campaigns: campaignsSummary,
      spaces: { configured: configuredSpaces, active: activeSpaces },
      open_alerts: Number(openAlertsRes.rows[0]?.total ?? 0),
      recent_errors: errorsRes.rows,
      telemetry_7d: {
        valid_impressions: Number(statsRes.rows[0]?.valid_impressions_7d ?? 0),
        valid_clicks: Number(statsRes.rows[0]?.valid_clicks_7d ?? 0),
        ivt_blocked: Number(statsRes.rows[0]?.ivt_blocked_7d ?? 0)
      }
    });
  } catch (err) {
    next(err);
  }
});

monitoringRouter.get('/worker-tasks', async (_req, res, next) => {
  try {
    const tasksRes = await query(
      `SELECT t.*, a.code AS agent_code, a.name AS agent_name, a.role AS agent_role
       FROM agent_tasks t
       INNER JOIN agents a ON a.id = t.agent_id
       ORDER BY t.created_at DESC
       LIMIT 100`
    );
    const slaRes = await query<{
      role: string;
      total_runs: string;
      failed_runs: string;
      avg_duration_ms: string | null;
    }>(
      `SELECT a.role,
              COUNT(t.id)::text AS total_runs,
              COUNT(t.id) FILTER (WHERE t.status = 'failed')::text AS failed_runs,
              ROUND(AVG(t.duration_ms))::text AS avg_duration_ms
       FROM agents a
       LEFT JOIN agent_tasks t ON t.agent_id = a.id AND t.created_at >= NOW() - INTERVAL '24 hours'
       GROUP BY a.role
       ORDER BY a.role ASC`
    );
    res.json({ tasks: tasksRes.rows, sla_by_role: slaRes.rows });
  } catch (err) {
    next(err);
  }
});
