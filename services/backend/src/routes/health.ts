import { Router } from 'express';
import { checkDatabaseHealth, query } from '../config/database.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const db = await checkDatabaseHealth();
  let workerOnline = false;
  let workerLastSeen: string | null = null;

  if (db.ok) {
    const workerRes = await query<{ last_seen_at: string }>(
      `SELECT last_seen_at FROM worker_heartbeats ORDER BY last_seen_at DESC LIMIT 1`
    );
    workerLastSeen = workerRes.rows[0]?.last_seen_at ?? null;
    if (workerLastSeen) {
      workerOnline = Date.now() - new Date(workerLastSeen).getTime() < 90_000;
    }
  }

  const statusCode = db.ok ? 200 : 503;
  res.status(statusCode).json({
    status: db.ok ? 'ok' : 'degraded',
    service: 'adflow-backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: db,
    worker: {
      online: workerOnline,
      lastSeenAt: workerLastSeen
    }
  });
});
