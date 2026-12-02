import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AGENT_BLUEPRINTS_100 } from '@adflow/shared';
import { env } from '../config/env.js';
import { pool, withTransaction } from '../config/database.js';
import { hashPassword } from '../utils/crypto.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const seedsDir = path.resolve(__dirname, '../../../../database/seeds');

async function runSeed(): Promise<void> {
  const seedFiles = (await fs.readdir(seedsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  for (const file of seedFiles) {
    const sql = await fs.readFile(path.join(seedsDir, file), 'utf8');
    await pool.query(sql);
    console.log(`[Seed] SQL aplicado: ${file}`);
  }

  // Cria administrador inicial somente se ainda não existir
  const existingAdmin = await pool.query('SELECT id FROM admins WHERE email = $1', [env.SEED_ADMIN_EMAIL]);
  if (!existingAdmin.rowCount || existingAdmin.rowCount === 0) {
    const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);
    await pool.query(
      `INSERT INTO admins (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'super_admin', TRUE)`,
      [env.SEED_ADMIN_NAME, env.SEED_ADMIN_EMAIL, passwordHash]
    );
    console.log(`[Seed] Super admin inicial criado: ${env.SEED_ADMIN_EMAIL}`);
  } else {
    console.log(`[Seed] Admin já existente: ${env.SEED_ADMIN_EMAIL}`);
  }

  // Garante os 100 agentes operacionais reais no banco de dados
  await withTransaction(async (client) => {
    for (const agent of AGENT_BLUEPRINTS_100) {
      await client.query(
        `INSERT INTO agents (code, name, role, status, current_task, interval_seconds, next_run_at)
         VALUES ($1, $2, $3, 'waiting', $4, $5, NOW())
         ON CONFLICT (code) DO NOTHING`,
        [agent.code, agent.name, agent.role, agent.defaultTask, agent.intervalSeconds]
      );
    }
  });

  console.log(`[Seed] ${AGENT_BLUEPRINTS_100.length} agentes operacionais verificados/inseridos.`);
}

runSeed()
  .then(async () => {
    await pool.end();
    console.log('[Seed] Concluído com sucesso.');
  })
  .catch(async (err) => {
    console.error('[Seed] Falha ao executar seed:', err);
    await pool.end();
    process.exit(1);
  });
