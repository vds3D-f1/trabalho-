import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { recordSystemLog } from '../utils/logger.js';

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

settingsRouter.get('/', async (_req, res, next) => {
  try {
    const result = await query(`SELECT key, value_json, description, updated_at FROM settings ORDER BY key ASC`);
    const contactsRes = await query(`SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 50`);
    res.json({ settings: result.rows, contact_messages: contactsRes.rows });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/:key', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const key = z.string().min(2).max(120).parse(req.params.key);
    const { value_json, description } = z
      .object({
        value_json: z.record(z.unknown()),
        description: z.string().max(500).optional()
      })
      .parse(req.body);

    const result = await query(
      `INSERT INTO settings (key, value_json, description, updated_by, updated_at)
       VALUES ($1, $2::jsonb, COALESCE($3, ''), $4, NOW())
       ON CONFLICT (key) DO UPDATE
       SET value_json = EXCLUDED.value_json,
           description = COALESCE(NULLIF($3, ''), settings.description),
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()
       RETURNING *`,
      [key, JSON.stringify(value_json), description ?? '', req.admin!.id]
    );
    await recordSystemLog('info', 'settings.update', `Configuração atualizada: ${key}`, {
      adminId: req.admin!.id
    });
    res.json({ setting: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

settingsRouter.post('/contacts/:id/status', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const { status } = z.object({ status: z.enum(['new', 'read', 'archived']) }).parse(req.body);
    const result = await query(
      `UPDATE contact_messages SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Mensagem não encontrada.' });
      return;
    }
    res.json({ message: result.rows[0] });
  } catch (err) {
    next(err);
  }
});
