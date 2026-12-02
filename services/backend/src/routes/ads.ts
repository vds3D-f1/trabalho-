import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { recordSystemLog } from '../utils/logger.js';

export const adsRouter = Router();
adsRouter.use(requireAuth);

const adSchema = z.object({
  campaign_id: z.string().uuid(),
  title: z.string().min(2).max(180),
  description: z.string().max(2000).default(''),
  format: z.enum(['video', 'banner', 'featured_card']),
  media_url: z.string().url(),
  thumbnail_url: z.string().url().nullable().optional(),
  destination_url: z.string().url(),
  cta_label: z.string().min(2).max(80).default('Visitar Anunciante'),
  duration_seconds: z.number().int().min(0).max(600).default(15),
  is_active: z.boolean().default(true),
  display_order: z.number().int().min(0).default(0)
});

adsRouter.get('/', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT a.*, c.title AS campaign_title, c.advertiser_name, c.status AS campaign_status,
              (SELECT COUNT(*)::int FROM valid_views vv WHERE vv.ad_id = a.id AND vv.is_valid = TRUE AND vv.event_type = 'impression') AS valid_impressions,
              (SELECT COUNT(*)::int FROM valid_views vv WHERE vv.ad_id = a.id AND vv.is_valid = TRUE AND vv.event_type = 'click') AS valid_clicks
       FROM ads a
       INNER JOIN campaigns c ON c.id = a.campaign_id
       ORDER BY a.display_order ASC, a.created_at DESC`
    );
    res.json({ ads: result.rows });
  } catch (err) {
    next(err);
  }
});

adsRouter.post('/', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const body = adSchema.parse(req.body);
    const result = await query(
      `INSERT INTO ads (campaign_id, title, description, format, media_url, thumbnail_url, destination_url, cta_label, duration_seconds, is_active, display_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        body.campaign_id,
        body.title.trim(),
        body.description.trim(),
        body.format,
        body.media_url.trim(),
        body.thumbnail_url ?? null,
        body.destination_url.trim(),
        body.cta_label.trim(),
        body.duration_seconds,
        body.is_active,
        body.display_order
      ]
    );
    await recordSystemLog('info', 'ads.create', `Anúncio criado: ${body.title}`, { adminId: req.admin!.id });
    res.status(201).json({ ad: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adsRouter.put('/:id', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const body = adSchema.partial().parse(req.body);
    const existing = await query(`SELECT * FROM ads WHERE id = $1`, [id]);
    const current = existing.rows[0];
    if (!current) {
      res.status(404).json({ error: 'Anúncio não encontrado.' });
      return;
    }

    const result = await query(
      `UPDATE ads
       SET campaign_id = $1,
           title = $2,
           description = $3,
           format = $4,
           media_url = $5,
           thumbnail_url = $6,
           destination_url = $7,
           cta_label = $8,
           duration_seconds = $9,
           is_active = $10,
           display_order = $11,
           updated_at = NOW()
       WHERE id = $12
       RETURNING *`,
      [
        body.campaign_id ?? current.campaign_id,
        body.title ?? current.title,
        body.description ?? current.description,
        body.format ?? current.format,
        body.media_url ?? current.media_url,
        body.thumbnail_url === undefined ? current.thumbnail_url : body.thumbnail_url,
        body.destination_url ?? current.destination_url,
        body.cta_label ?? current.cta_label,
        body.duration_seconds ?? current.duration_seconds,
        body.is_active ?? current.is_active,
        body.display_order ?? current.display_order,
        id
      ]
    );
    res.json({ ad: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adsRouter.post('/:id/toggle', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(
      `UPDATE ads SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Anúncio não encontrado.' });
      return;
    }
    res.json({ ad: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adsRouter.delete('/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(`DELETE FROM ads WHERE id = $1 RETURNING id`, [id]);
    if (!result.rowCount) {
      res.status(404).json({ error: 'Anúncio não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
