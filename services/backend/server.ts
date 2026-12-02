import { createApp } from './app.js';
import { checkDatabaseHealth, pool } from './config/database.js';
import { env } from './config/env.js';
import { recordSystemLog } from './utils/logger.js';

const app = createApp();

const server = app.listen(env.PORT, async () => {
  const db = await checkDatabaseHealth();
  console.log(`[Backend] Servidor ADFLOW/ADVIEW escutando na porta ${env.PORT}`);
  if (db.ok) {
    await recordSystemLog('info', 'backend.boot', `Backend iniciado com PostgreSQL conectado (${db.latencyMs}ms)`);
  } else {
    console.error('[Backend] Atenção: falha inicial no PostgreSQL:', db.error);
  }
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[Backend] Sinal ${signal} recebido. Encerrando...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
