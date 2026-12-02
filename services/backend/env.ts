import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(10, 'DATABASE_URL é obrigatória'),
  DB_SSL: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET deve ter pelo menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('12h'),
  ADVIEW_URL: z.string().url().default('http://localhost:5173'),
  ADFLOW_URL: z.string().url().default('http://localhost:5174'),
  API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  SEED_ADMIN_NAME: z.string().default('Administrador Principal'),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@seudominio.com'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('TroqueEstaSenhaInicial123!')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Erro de validação nas variáveis de ambiente do backend:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
