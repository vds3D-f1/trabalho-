import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { hashPassword } from '../utils/crypto.js';
import { recordSystemLog } from '../utils/logger.js';

export const adminsRouter = Router();
adminsRouter.use(requireAuth);

const createAdminSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(190),
  password: z.string().min(8),
  role: z.enum(['super_admin', 'admin', 'operator', 'viewer']).default('operator')
});

adminsRouter.get('/', requireRole('super_admin', 'admin'), async (_req, res, next) => {
  try {
    const adminsRes = await query(
      `SELECT id, name, email, role, is_active, last_login_at, created_at, updated_at
       FROM admins
       ORDER BY created_at ASC`
    );
    const usersRes = await query(`SELECT * FROM users ORDER BY created_at DESC LIMIT 100`);
    res.json({ admins: adminsRes.rows, advertisers: usersRes.rows });
  } catch (err) {
    next(err);
  }
});

adminsRouter.post('/', requireRole('super_admin'), async (req, res, next) => {
  try {
    const body = createAdminSchema.parse(req.body);
    const passwordHash = await hashPassword(body.password);
    const result = await query(
      `INSERT INTO admins (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       RETURNING id, name, email, role, is_active, created_at`,
      [body.name.trim(), body.email.toLowerCase().trim(), passwordHash, body.role]
    );
    await recordSystemLog('security', 'admins.create', `Novo administrador cadastrado: ${body.email}`, {
      createdBy: req.admin!.id,
      role: body.role
    });
    res.status(201).json({ admin: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminsRouter.post('/:id/toggle', requireRole('super_admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    if (id === req.admin!.id) {
      res.status(400).json({ error: 'Você não pode desativar a própria conta autenticada.' });
      return;
    }
    const result = await query(
      `UPDATE admins SET is_active = NOT is_active, updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, email, role, is_active`,
      [id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Administrador não encontrado.' });
      return;
    }
    res.json({ admin: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

const advertiserSchema = z.object({
  name: z.string().min(2).max(150),
  email: z.string().email().max(190),
  company_name: z.string().max(160).optional(),
  website_url: z.string().url().optional().or(z.literal(''))
});

adminsRouter.post('/advertisers', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const body = advertiserSchema.parse(req.body);
    const result = await query(
      `INSERT INTO users (name, email, company_name, website_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [body.name.trim(), body.email.toLowerCase().trim(), body.company_name?.trim() || null, body.website_url || null]
    );
    res.status(201).json({ advertiser: result.rows[0] });
  } catch (err) {
    next(err);
  }
});
