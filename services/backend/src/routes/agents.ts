import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { recordSystemLog } from '../utils/logger.js';

export const agentsRouter = Router();
agentsRouter.use(requireAuth);

agentsRouter.get('/', async (req, res, next) => {
  try {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : null;
    const roleFilter = typeof req.query.role === 'string' ? req.query.role : null;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : null;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (statusFilter && statusFilter !== 'all') {
      params.push(statusFilter);
      conditions.push(`status = $${params.length}`);
    }
    if (roleFilter && roleFilter !== 'all') {
      params.push(roleFilter);
      conditions.push(`role = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(code ILIKE $${params.length} OR name ILIKE $${params.length} OR current_task ILIKE $${params.length})`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const agentsRes = await query(
      `SELECT * FROM agents ${whereSql} ORDER BY code ASC`,
      params
    );

    const summaryRes = await query<{ status: string; total: string }>(
      `SELECT status, COUNT(*)::text AS total FROM agents GROUP BY status`
    );

    const summary = { total: 0, running: 0, waiting: 0, paused: 0, error: 0 };
    for (const row of summaryRes.rows) {
      const count = Number(row.total);
      summary.total += count;
      if (row.status === 'running') summary.running = count;
      if (row.status === 'waiting') summary.waiting = count;
      if (row.status === 'paused') summary.paused = count;
      if (row.status === 'error') summary.error = count;
    }

    const recentTasksRes = await query(
      `SELECT t.*, a.code AS agent_code, a.name AS agent_name, a.role AS agent_role
       FROM agent_tasks t
       INNER JOIN agents a ON a.id = t.agent_id
       ORDER BY t.created_at DESC
       LIMIT 40`
    );

    res.json({
      agents: agentsRes.rows,
      summary,
      recent_tasks: recentTasksRes.rows
    });
  } catch (err) {
    next(err);
  }
});

agentsRouter.get('/:id/history', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const agentRes = await query(`SELECT * FROM agents WHERE id = $1`, [id]);
    if (!agentRes.rowCount) {
      res.status(404).json({ error: 'Agente não encontrado.' });
      return;
    }

    const tasksRes = await query(
      `SELECT * FROM agent_tasks WHERE agent_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [id]
    );
    res.json({ agent: agentRes.rows[0], tasks: tasksRes.rows });
  } catch (err) {
    next(err);
  }
});

agentsRouter.post('/:id/pause', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(
      `UPDATE agents SET status = 'paused', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Agente não encontrado.' });
      return;
    }
    await recordSystemLog('info', 'agents.pause', `Agente pausado: ${result.rows[0].code}`, {
      adminId: req.admin!.id
    });
    res.json({ agent: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

agentsRouter.post('/:id/resume', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(
      `UPDATE agents SET status = 'waiting', next_run_at = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Agente não encontrado.' });
      return;
    }
    await recordSystemLog('info', 'agents.resume', `Agente reativado: ${result.rows[0].code}`, {
      adminId: req.admin!.id
    });
    res.json({ agent: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

agentsRouter.post('/:id/run', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const agentRes = await query<{ id: string; code: string; current_task: string; status: string }>(
      `SELECT id, code, current_task, status FROM agents WHERE id = $1`,
      [id]
    );
    const agent = agentRes.rows[0];
    if (!agent) {
      res.status(404).json({ error: 'Agente não encontrado.' });
      return;
    }

    const taskRes = await query(
      `INSERT INTO agent_tasks (agent_id, task_name, status, trigger_type)
       VALUES ($1, $2, 'queued', 'manual')
       RETURNING *`,
      [agent.id, agent.current_task || 'Execução manual solicitada pelo ADFLOW']
    );

    if (agent.status === 'paused') {
      await query(`UPDATE agents SET status = 'waiting', next_run_at = NOW(), updated_at = NOW() WHERE id = $1`, [
        agent.id
      ]);
    } else {
      await query(`UPDATE agents SET next_run_at = NOW(), updated_at = NOW() WHERE id = $1`, [agent.id]);
    }

    await recordSystemLog('info', 'agents.manual_run', `Execução manual enfileirada para ${agent.code}`, {
      adminId: req.admin!.id,
      taskId: taskRes.rows[0].id
    });

    res.status(202).json({ task: taskRes.rows[0] });
  } catch (err) {
    next(err);
  }
});

agentsRouter.post('/bulk-action', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const { action } = z.object({ action: z.enum(['pause_all', 'resume_all']) }).parse(req.body);
    if (action === 'pause_all') {
      await query(`UPDATE agents SET status = 'paused', updated_at = NOW() WHERE status <> 'running'`);
    } else {
      await query(`UPDATE agents SET status = 'waiting', next_run_at = NOW(), updated_at = NOW() WHERE status = 'paused'`);
    }
    await recordSystemLog('info', 'agents.bulk', `Ação em lote nos agentes: ${action}`, {
      adminId: req.admin!.id
    });
    res.json({ ok: true, action });
  } catch (err) {
    next(err);
  }
});
