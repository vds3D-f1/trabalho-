import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { recordSystemLog } from '../utils/logger.js';

export const adSpacesRouter = Router();
adSpacesRouter.use(requireAuth);

const adSpaceSchema = z.object({
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(140),
  description: z.string().max(1000).default(''),
  source: z.enum(['own_campaign', 'monetag']),
  format: z.enum([
    'video',
    'banner',
    'featured_card',
    'monetag_multitag',
    'monetag_popunder',
    'monetag_push',
    'monetag_in_page_push',
    'monetag_vignette',
    'monetag_interstitial',
    'monetag_direct_link'
  ]),
  placement: z.enum([
    'hero_video',
    'grid_top',
    'grid_middle',
    'sidebar',
    'footer_banner',
    'global_head',
    'global_body',
    'direct_link'
  ]),
  monetag_zone_id: z.string().max(80).nullable().optional(),
  monetag_script_html: z.string().max(10000).nullable().optional(),
  monetag_direct_url: z.string().url().nullable().optional().or(z.literal('')),
  is_active: z.boolean().default(false)
});

adSpacesRouter.get('/', async (_req, res, next) => {
  try {
    const result = await query(`SELECT * FROM ad_spaces ORDER BY source ASC, created_at ASC`);
    res.json({ spaces: result.rows });
  } catch (err) {
    next(err);
  }
});

adSpacesRouter.post('/', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const body = adSpaceSchema.parse(req.body);
    const result = await query(
      `INSERT INTO ad_spaces (slug, name, description, source, format, placement, monetag_zone_id, monetag_script_html, monetag_direct_url, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        body.slug,
        body.name.trim(),
        body.description.trim(),
        body.source,
        body.format,
        body.placement,
        body.monetag_zone_id?.trim() || null,
        body.monetag_script_html || null,
        body.monetag_direct_url?.trim() || null,
        body.is_active
      ]
    );
    await recordSystemLog('info', 'ad_spaces.create', `Espaço publicitário criado: ${body.name}`, {
      adminId: req.admin!.id
    });
    res.status(201).json({ space: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adSpacesRouter.put('/:id', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const body = adSpaceSchema.partial().parse(req.body);
    const existing = await query(`SELECT * FROM ad_spaces WHERE id = $1`, [id]);
    const current = existing.rows[0];
    if (!current) {
      res.status(404).json({ error: 'Espaço publicitário não encontrado.' });
      return;
    }

    const result = await query(
      `UPDATE ad_spaces
       SET name = $1,
           description = $2,
           format = $3,
           placement = $4,
           monetag_zone_id = $5,
           monetag_script_html = $6,
           monetag_direct_url = $7,
           is_active = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        body.name ?? current.name,
        body.description ?? current.description,
        body.format ?? current.format,
        body.placement ?? current.placement,
        body.monetag_zone_id === undefined ? current.monetag_zone_id : body.monetag_zone_id?.trim() || null,
        body.monetag_script_html === undefined ? current.monetag_script_html : body.monetag_script_html || null,
        body.monetag_direct_url === undefined ? current.monetag_direct_url : body.monetag_direct_url?.trim() || null,
        body.is_active ?? current.is_active,
        id
      ]
    );
    await recordSystemLog('info', 'ad_spaces.update', `Espaço publicitário atualizado: ${current.slug}`, {
      adminId: req.admin!.id
    });
    res.json({ space: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adSpacesRouter.post('/:id/toggle', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(
      `UPDATE ad_spaces SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Espaço não encontrado.' });
      return;
    }
    res.json({ space: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adSpacesRouter.delete('/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(`DELETE FROM ad_spaces WHERE id = $1 RETURNING id`, [id]);
    if (!result.rowCount) {
      res.status(404).json({ error: 'Espaço não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
