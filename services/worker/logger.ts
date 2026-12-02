import type { AlertSeverity, LogLevel } from '@adflow/shared';
import { query } from '../config/database.js';

export async function logWorker(
  level: LogLevel,
  source: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] [${source}] ${message}`;
  if (level === 'error' || level === 'security') {
    console.error(line);
  } else {
    console.log(line);
  }

  try {
    await query(
      `INSERT INTO system_logs (level, source, message, metadata) VALUES ($1, $2, $3, $4)`,
      [level, source, message, metadata ? JSON.stringify(metadata) : null]
    );
  } catch (err) {
    console.error('[Worker Log Persist Error]', err instanceof Error ? err.message : err);
  }
}

export async function raiseAlertIfNotOpen(
  title: string,
  message: string,
  severity: AlertSeverity,
  source: string
): Promise<boolean> {
  const existing = await query<{ id: string }>(
    `SELECT id FROM alerts WHERE title = $1 AND status IN ('open', 'acknowledged') LIMIT 1`,
    [title]
  );

  if (existing.rowCount && existing.rowCount > 0) {
    return false;
  }

  await query(
    `INSERT INTO alerts (title, message, severity, status, source)
     VALUES ($1, $2, $3, 'open', $4)`,
    [title, message, severity, source]
  );
  return true;
}
