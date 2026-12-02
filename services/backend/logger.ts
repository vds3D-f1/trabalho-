import type { LogLevel } from '@adflow/shared';
import { query } from '../config/database.js';

export async function recordSystemLog(
  level: LogLevel,
  source: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const timestamp = new Date().toISOString();
  const consolePayload = `[${timestamp}] [${level.toUpperCase()}] [${source}] ${message}`;
  if (level === 'error' || level === 'security') {
    console.error(consolePayload, metadata ?? '');
  } else {
    console.log(consolePayload);
  }

  try {
    await query(
      `INSERT INTO system_logs (level, source, message, metadata) VALUES ($1, $2, $3, $4)`,
      [level, source, message, metadata ? JSON.stringify(metadata) : null]
    );
  } catch (err) {
    console.error('[Logger Persist Error]', err instanceof Error ? err.message : err);
  }
}
