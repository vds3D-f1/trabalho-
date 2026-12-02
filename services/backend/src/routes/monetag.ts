import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  getMonetagConfig,
  updateMonetagConfig,
  verifyMonetagInstallation
} from '../services/monetagService.js';
import { recordSystemLog } from '../utils/logger.js';

export const monetagRouter = Router();
monetagRouter.use(requireAuth);

const configSchema = z.object({
  is_enabled: z.boolean(),
  site_domain: z.string().max(255).default(''),
  verification_method: z.enum(['meta_tag', 'sw_file']),
  verification_meta_tag: z.string().max(1000).default(''),
  sw_js_content: z.string().max(20000).default(''),
  api_endpoint_url: z.string().url().nullable().optional().or(z.literal('')),
  api_token: z.string().max(500).optional()
});

monetagRouter.get('/config', async (_req, res, next) => {
  try {
    const config = await getMonetagConfig();
    const spacesRes = await query(`SELECT * FROM ad_spaces WHERE source = 'monetag' ORDER BY created_at ASC`);
    res.json({ config, spaces: spacesRes.rows });
  } catch (err) {
    next(err);
  }
});

monetagRouter.put('/config', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const body = configSchema.parse(req.body);
    const updated = await updateMonetagConfig({
      is_enabled: body.is_enabled,
      site_domain: body.site_domain,
      verification_method: body.verification_method,
      verification_meta_tag: body.verification_meta_tag,
      sw_js_content: body.sw_js_content,
      api_endpoint_url: body.api_endpoint_url || null,
      api_token: body.api_token
    });
    await recordSystemLog('info', 'monetag.config', 'Configuração oficial Monetag atualizada', {
      adminId: req.admin!.id,
      is_enabled: body.is_enabled
    });
    res.json({ config: updated });
  } catch (err) {
    next(err);
  }
});

monetagRouter.post('/verify', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const targetUrl = typeof req.body?.adviewUrl === 'string' ? req.body.adviewUrl : undefined;
    const verification = await verifyMonetagInstallation(targetUrl);
    await recordSystemLog(
      verification.ok ? 'info' : 'warn',
      'monetag.verify',
      verification.summary,
      { ...verification }
    );
    res.json({ verification });
  } catch (err) {
    next(err);
  }
});

const monetagReportSchema = z.object({
  report_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  zone_id: z.string().max(80).nullable().optional(),
  format: z.string().min(2).max(64),
  impressions: z.number().int().min(0),
  clicks: z.number().int().min(0),
  revenue_cents: z.number().int().min(0),
  currency: z.string().min(3).max(8).default('USD'),
  source_note: z.string().max(300).default('Registro manual copiado do painel oficial Monetag')
});

monetagRouter.get('/reports', async (_req, res, next) => {
  try {
    const reportsRes = await query(
      `SELECT * FROM monetag_reports ORDER BY report_date DESC, created_at DESC LIMIT 200`
    );
    res.json({ reports: reportsRes.rows });
  } catch (err) {
    next(err);
  }
});

monetagRouter.post('/reports', requireRole('super_admin', 'admin', 'operator'), async (req, res, next) => {
  try {
    const body = monetagReportSchema.parse(req.body);
    const result = await query(
      `INSERT INTO monetag_reports (report_date, zone_id, format, impressions, clicks, revenue_cents, currency, source_note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        body.report_date,
        body.zone_id || null,
        body.format,
        body.impressions,
        body.clicks,
        body.revenue_cents,
        body.currency.toUpperCase(),
        body.source_note
      ]
    );
    await recordSystemLog('info', 'monetag.reports', 'Relatório oficial Monetag registrado manualmente', {
      adminId: req.admin!.id,
      report_date: body.report_date
    });
    res.status(201).json({ report: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

monetagRouter.delete('/reports/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const result = await query(`DELETE FROM monetag_reports WHERE id = $1 RETURNING id`, [id]);
    if (!result.rowCount) {
      res.status(404).json({ error: 'Registro não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
