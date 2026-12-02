import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { recordSystemLog } from '../utils/logger.js';

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth);

const campaignSchema = z.object({
  title: z.string().min(3).max(180),
  advertiser_name: z.string().min(2).max(160),
  advertiser_website: z.string().url(),
  advertiser_description: z.string().max(2000).default(''),
  status: z.enum(['draft', 'pending_review', 'approved', 'paused', 'completed', 'rejected']).default('draft'),
  budget_cents: z.number().int().min(0).default(0),
  daily_limit_views: z.number().int().positive().nullable().optional(),
  priority: z.number().int().min(1).max(100).default(1),
  starts_at: z.string().datetime().nullable().optional(),
  ends_at: z.string().datetime().nullable().optional()
});

campaignsRouter.get('/', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*,
              (SELECT COUNT(*)::int FROM ads a WHERE a.campaign_id = c.id) AS ads_count,
              (SELECT COUNT(*)::int FROM valid_views vv WHERE vv.campaign_id = c.id AND vv.is_valid = TRUE AND vv.event_type = 'impression') AS valid_impressions,
              (SELECT COUNT(*)::int FROM valid_views vv WHERE vv.campaign_id = c.id AND vv.is_valid = TRUE AND vv.event_type = 'click') AS valid_clicks
       FROM campaigns c
       ORDER BY c.created_at DESC`
    );
    res.json({ campaigns: result.rows });
  } catch (err) {
    next(err);
  }
});

campaignsRouter.post('/', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const body = campaignSchema.parse(req.body);
    const approvedBy = body.status === 'approved' ? req.admin!.id : null;
    const result = await query(
      `INSERT INTO campaigns (title, advertiser_name, advertiser_website, advertiser_description, status, budget_cents, daily_limit_views, priority, starts_at, ends_at, approved_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        body.title.trim(),
        body.advertiser_name.trim(),
        body.advertiser_website.trim(),
        body.advertiser_description.trim(),
        body.status,
        body.budget_cents,
        body.daily_limit_views ?? null,
        body.priority,
        body.starts_at ?? null,
        body.ends_at ?? null,
        approvedBy
      ]
    );
    await recordSystemLog('info', 'campaigns.create', `Campanha criada: ${body.title}`, {
      adminId: req.admin!.id
    });
    res.status(201).json({ campaign: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

campaignsRouter.put('/:id', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const body = campaignSchema.partial().parse(req.body);
    const existing = await query(`SELECT * FROM campaigns WHERE id = $1`, [id]);
    const current = existing.rows[0];
    if (!current) {
      res.status(404).json({ error: 'Campanha não encontrada.' });
      return;
    }

    const nextStatus = body.status ?? current.status;
    const approvedBy = nextStatus === 'approved' ? req.admin!.id : current.approved_by;

    const result = await query(
      `UPDATE campaigns
       SET title = $1,
           advertiser_name = $2,
           advertiser_website = $3,
           advertiser_description = $4,
           status = $5,
           budget_cents = $6,
           daily_limit_views = $7,
           priority = $8,
           starts_at = $9,
           ends_at = $10,
           approved_by = $11,
           updated_at = NOW()
       WHERE id = $12
       RETURNING *`,
      [
        body.title ?? current.title,
        body.advertiser_name ?? current.advertiser_name,
        body.advertiser_website ?? current.advertiser_website,
        body.advertiser_description ?? current.advertiser_description,
        nextStatus,
        body.budget_cents ?? current.budget_cents,
        body.daily_limit_views === undefined ? current.daily_limit_views : body.daily_limit_views,
        body.priority ?? current.priority,
        body.starts_at === undefined ? current.starts_at : body.starts_at,
        body.ends_at === undefined ? current.ends_at : body.ends_at,
        approvedBy,
        id
      ]
    );

    await recordSystemLog('info', 'campaigns.update', `Campanha atualizada (${nextStatus}): ${id}`, {
      adminId: req.admin!.id
    });
    res.json({ campaign: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

campaignsRouter.post('/:id/status', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const { status } = z
      .object({ status: z.enum(['draft', 'pending_review', 'approved', 'paused', 'completed', 'rejected']) })
      .parse(req.body);

    const result = await query(
      `UPDATE campaigns
       SET status = $1,
           approved_by = CASE WHEN $1 = 'approved' THEN $2 ELSE approved_by END,
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, req.admin!.id, id]
    );

    if (!result.rowCount) {
      res.status(404).json({ error: 'Campanha não encontrada.' });
      return;
    }

    await recordSystemLog('info', 'campaigns.status', `Status da campanha alterado para ${status}`, {
      campaignId: id,
      adminId: req.admin!.id
    });
    res.json({ campaign: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

campaignsRouter.delete('/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(`DELETE FROM campaigns WHERE id = $1 RETURNING id`, [id]);
    if (!result.rowCount) {
      res.status(404).json({ error: 'Campanha não encontrada.' });
      return;
    }
    await recordSystemLog('warn', 'campaigns.delete', `Campanha removida: ${id}`, { adminId: req.admin!.id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
