import { AGENT_BLUEPRINTS_100, type AgentRecord } from '@adflow/shared';
import { query, withTransaction } from '../config/database.js';
import { env } from '../config/env.js';
import { executeAgentRoleTask } from '../agents/executors.js';
import { logWorker } from '../utils/logger.js';

export class TaskEngine {
  private activeCount = 0;
  private isShuttingDown = false;
  private recentDispatchTimestamps: number[] = [];

  public getActiveCount(): number {
    return this.activeCount;
  }

  public getTasksLastMinuteCount(): number {
    const cutoff = Date.now() - 60_000;
    this.recentDispatchTimestamps = this.recentDispatchTimestamps.filter((ts) => ts >= cutoff);
    return this.recentDispatchTimestamps.length;
  }

  public async ensureAgentsAndRecover(): Promise<void> {
    await withTransaction(async (client) => {
      for (const bp of AGENT_BLUEPRINTS_100) {
        await client.query(
          `INSERT INTO agents (code, name, role, status, current_task, interval_seconds, next_run_at)
           VALUES ($1, $2, $3, 'waiting', $4, $5, NOW())
           ON CONFLICT (code) DO NOTHING`,
          [bp.code, bp.name, bp.role, bp.defaultTask, bp.intervalSeconds]
        );
      }
    });

    // Recupera tarefas interrompidas de execuções anteriores que sofreram queda
    const recoveredTasks = await query<{ id: string; agent_id: string }>(
      `UPDATE agent_tasks
       SET status = 'recovered',
           finished_at = NOW(),
           error_message = 'Tarefa interrompida por reinicialização do Worker e recuperada automaticamente.'
       WHERE status = 'running'
       RETURNING id, agent_id`
    );

    const resetAgents = await query<{ id: string }>(
      `UPDATE agents
       SET status = 'waiting',
           next_run_at = NOW(),
           updated_at = NOW()
       WHERE status = 'running'
       RETURNING id`
    );

    if ((recoveredTasks.rowCount ?? 0) > 0 || (resetAgents.rowCount ?? 0) > 0) {
      await logWorker(
        'warn',
        'worker.recovery',
        `Recuperação automática executada: ${recoveredTasks.rowCount ?? 0} tarefa(s) e ${resetAgents.rowCount ?? 0} agente(s) restaurados.`,
        { workerId: env.WORKER_ID }
      );
    }
  }

  public async sendHeartbeat(): Promise<void> {
    await query(
      `INSERT INTO worker_heartbeats (worker_id, status, active_concurrency, max_concurrency, tasks_last_minute, last_seen_at, metadata)
       VALUES ($1, 'online', $2, $3, $4, NOW(), $5::jsonb)
       ON CONFLICT (worker_id) DO UPDATE
       SET status = 'online',
           active_concurrency = EXCLUDED.active_concurrency,
           max_concurrency = EXCLUDED.max_concurrency,
           tasks_last_minute = EXCLUDED.tasks_last_minute,
           last_seen_at = NOW(),
           metadata = EXCLUDED.metadata`,
      [
        env.WORKER_ID,
        this.activeCount,
        env.WORKER_CONCURRENCY,
        this.getTasksLastMinuteCount(),
        JSON.stringify({ pid: process.pid, nodeVersion: process.version })
      ]
    );
  }

  public async tick(): Promise<void> {
    if (this.isShuttingDown) return;

    while (
      !this.isShuttingDown &&
      this.activeCount < env.WORKER_CONCURRENCY &&
      this.getTasksLastMinuteCount() < env.WORKER_MAX_TASKS_PER_MINUTE
    ) {
      const dispatched = await this.claimAndDispatchNext();
      if (!dispatched) break;
    }
  }

  private async claimAndDispatchNext(): Promise<boolean> {
    const claimed = await withTransaction(async (client) => {
      // 1. Prioriza tarefas manuais já enfileiradas na tabela agent_tasks
      const manualTaskRes = await client.query<{ task_id: string; agent_id: string }>(
        `SELECT t.id AS task_id, a.id AS agent_id
         FROM agent_tasks t
         INNER JOIN agents a ON a.id = t.agent_id
         WHERE t.status = 'queued' AND a.status <> 'paused' AND a.status <> 'running'
         ORDER BY t.created_at ASC
         LIMIT 1
         FOR UPDATE OF t, a SKIP LOCKED`
      );

      if (manualTaskRes.rowCount && manualTaskRes.rows[0]) {
        const { task_id, agent_id } = manualTaskRes.rows[0];
        await client.query(
          `UPDATE agent_tasks SET status = 'running', started_at = NOW() WHERE id = $1`,
          [task_id]
        );
        const agentRes = await client.query<AgentRecord>(
          `UPDATE agents SET status = 'running', updated_at = NOW() WHERE id = $1 RETURNING *`,
          [agent_id]
        );
        return { agent: agentRes.rows[0]!, taskId: task_id };
      }

      // 2. Caso não haja tarefa manual, seleciona o próximo agente agendado com next_run_at <= NOW()
      const scheduledAgentRes = await client.query<AgentRecord>(
        `SELECT *
         FROM agents
         WHERE status IN ('waiting', 'error')
           AND (next_run_at IS NULL OR next_run_at <= NOW())
         ORDER BY next_run_at ASC NULLS FIRST, code ASC
         LIMIT 1
         FOR UPDATE SKIP LOCKED`
      );

      const agent = scheduledAgentRes.rows[0];
      if (!agent) return null;

      await client.query(`UPDATE agents SET status = 'running', updated_at = NOW() WHERE id = $1`, [agent.id]);
      const insertedTask = await client.query<{ id: string }>(
        `INSERT INTO agent_tasks (agent_id, task_name, status, trigger_type, started_at)
         VALUES ($1, $2, 'running', 'scheduled', NOW())
         RETURNING id`,
        [agent.id, agent.current_task || agent.role]
      );

      return { agent, taskId: insertedTask.rows[0]!.id };
    });

    if (!claimed) return false;

    this.activeCount += 1;
    this.recentDispatchTimestamps.push(Date.now());

    void this.executeClaimedTask(claimed.agent, claimed.taskId);
    return true;
  }

  private async executeClaimedTask(agent: AgentRecord, taskId: string): Promise<void> {
    const started = Date.now();
    try {
      const result = await executeAgentRoleTask(agent);
      const durationMs = Date.now() - started;

      await withTransaction(async (client) => {
        await client.query(
          `UPDATE agent_tasks
           SET status = 'completed',
               finished_at = NOW(),
               duration_ms = $1,
               result_payload = $2::jsonb
           WHERE id = $3`,
          [durationMs, JSON.stringify(result.payload), taskId]
        );

        await client.query(
          `UPDATE agents
           SET status = CASE WHEN status = 'paused' THEN 'paused' ELSE 'waiting' END,
               last_run_at = NOW(),
               next_run_at = NOW() + ($1::text || ' seconds')::interval,
               total_tasks_executed = total_tasks_executed + 1,
               last_result_summary = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [String(agent.interval_seconds), result.summary, agent.id]
        );
      });
    } catch (err) {
      const durationMs = Date.now() - started;
      const errMsg = err instanceof Error ? err.message : 'Erro desconhecido na execução do agente';

      await withTransaction(async (client) => {
        await client.query(
          `UPDATE agent_tasks
           SET status = 'failed',
               finished_at = NOW(),
               duration_ms = $1,
               error_message = $2
           WHERE id = $3`,
          [durationMs, errMsg, taskId]
        );

        await client.query(
          `UPDATE agents
           SET status = CASE WHEN status = 'paused' THEN 'paused' ELSE 'error' END,
               last_run_at = NOW(),
               next_run_at = NOW() + ($1::text || ' seconds')::interval,
               error_count = error_count + 1,
               last_result_summary = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [String(Math.max(agent.interval_seconds, 60)), `Erro: ${errMsg}`, agent.id]
        );
      });

      await logWorker('error', agent.code, `Falha na execução do agente ${agent.name}: ${errMsg}`, {
        taskId,
        role: agent.role
      });
    } finally {
      this.activeCount = Math.max(0, this.activeCount - 1);
    }
  }

  public async shutdown(): Promise<void> {
    this.isShuttingDown = true;
    const deadline = Date.now() + 10_000;
    while (this.activeCount > 0 && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 250));
    }
    await query(`UPDATE worker_heartbeats SET status = 'offline', last_seen_at = NOW() WHERE worker_id = $1`, [
      env.WORKER_ID
    ]).catch(() => undefined);
  }
}
