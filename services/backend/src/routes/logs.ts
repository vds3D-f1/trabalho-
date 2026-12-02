import { Router } from 'express';
import { query } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';

export const logsRouter = Router();
logsRouter.use(requireAuth);

logsRouter.get('/', async (req, res, next) => {
  try {
    const level = typeof req.query.level === 'string' ? req.query.level : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const limit = Math.min(Math.max(Number(req.query.limit ?? 150), 1), 500);

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (level !== 'all') {
      params.push(level);
      conditions.push(`level = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(source ILIKE $${params.length} OR message ILIKE $${params.length})`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);

    const result = await query(
      `SELECT * FROM system_logs ${whereSql} ORDER BY created_at DESC LIMIT $${params.length}`,
      params
    );
    res.json({ logs: result.rows });
  } catch (err) {
    next(err);
  }
});
