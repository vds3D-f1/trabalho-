import { pool } from './config/database.js';
import { env } from './config/env.js';
import { TaskEngine } from './queue/taskEngine.js';
import { logWorker } from './utils/logger.js';

const engine = new TaskEngine();
let pollTimer: NodeJS.Timeout | null = null;
let heartbeatTimer: NodeJS.Timeout | null = null;

async function startWorker(): Promise<void> {
  console.log(`[Worker] Iniciando ${env.WORKER_ID} (concorrência=${env.WORKER_CONCURRENCY}, limite/min=${env.WORKER_MAX_TASKS_PER_MINUTE})...`);

  await engine.ensureAgentsAndRecover();
  await engine.sendHeartbeat();
  await logWorker('info', 'worker.boot', `Worker ${env.WORKER_ID} iniciado com 100 agentes operacionais.`);

  await engine.tick();

  pollTimer = setInterval(() => {
    void engine.tick().catch((err) => {
      console.error('[Worker Tick Error]', err instanceof Error ? err.message : err);
    });
  }, env.WORKER_POLL_INTERVAL_MS);

  heartbeatTimer = setInterval(() => {
    void engine.sendHeartbeat().catch((err) => {
      console.error('[Worker Heartbeat Error]', err instanceof Error ? err.message : err);
    });
  }, env.WORKER_HEARTBEAT_INTERVAL_MS);
}

async function handleShutdown(signal: string): Promise<void> {
  console.log(`[Worker] Sinal ${signal} recebido. Finalizando tarefas em andamento...`);
  if (pollTimer) clearInterval(pollTimer);
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  await engine.shutdown();
  await pool.end();
  process.exit(0);
}

process.on('SIGINT', () => void handleShutdown('SIGINT'));
process.on('SIGTERM', () => void handleShutdown('SIGTERM'));

startWorker().catch(async (err) => {
  console.error('[Worker Fatal Error]', err);
  await pool.end().catch(() => undefined);
  process.exit(1);
});
