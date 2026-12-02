import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(10, 'DATABASE_URL é obrigatória para o Worker'),
  DB_SSL: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  ADVIEW_URL: z.string().url().default('http://localhost:5173'),
  ADFLOW_URL: z.string().url().default('http://localhost:5174'),
  API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  WORKER_ID: z.string().default(`worker-${process.pid}`),
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(5),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().int().min(1000).max(60000).default(4000),
  WORKER_HEARTBEAT_INTERVAL_MS: z.coerce.number().int().min(5000).max(120000).default(15000),
  WORKER_MAX_TASKS_PER_MINUTE: z.coerce.number().int().min(10).max(600).default(120)
});

const parsed = workerEnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('[Worker Env Error]', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
