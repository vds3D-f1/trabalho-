import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const alertsRouter = Router();
alertsRouter.use(requireAuth);

alertsRouter.get('/', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const whereSql = status !== 'all' ? `WHERE status = $1` : '';
    const params = status !== 'all' ? [status] : [];
    const result = await query(
      `SELECT * FROM alerts ${whereSql} ORDER BY created_at DESC LIMIT 200`,
      params
    );
    res.json({ alerts: result.rows });
  } catch (err) {
    next(err);
  }
});

alertsRouter.post('/:id/status', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const { status } = z.object({ status: z.enum(['open', 'acknowledged', 'resolved']) }).parse(req.body);
    const result = await query(
      `UPDATE alerts
       SET status = $1,
           resolved_at = CASE WHEN $1 = 'resolved' THEN NOW() ELSE NULL END
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Alerta não encontrado.' });
      return;
    }
    res.json({ alert: result.rows[0] });
  } catch (err) {
    next(err);
  }
});
