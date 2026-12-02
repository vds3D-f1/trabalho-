import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.resolve(__dirname, '../../../../database/migrations');

async function runMigrations(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const files = (await fs.readdir(migrationsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  for (const file of files) {
    const existing = await pool.query('SELECT version FROM schema_migrations WHERE version = $1', [file]);
    if (existing.rowCount && existing.rowCount > 0) {
      console.log(`[Migrate] Já aplicada: ${file}`);
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
    });
    console.log(`[Migrate] Aplicada com sucesso: ${file}`);
  }
}

runMigrations()
  .then(async () => {
    await pool.end();
    console.log('[Migrate] Processo concluído.');
  })
  .catch(async (err) => {
    console.error('[Migrate] Falha ao executar migrações:', err);
    await pool.end();
    process.exit(1);
  });
