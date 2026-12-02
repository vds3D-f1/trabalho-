import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { recordSystemLog } from '../utils/logger.js';

export const financialRouter = Router();
financialRouter.use(requireAuth);

const transactionSchema = z.object({
  source: z.enum(['monetag', 'own_campaign', 'payout', 'adjustment']),
  status: z.enum(['pending', 'confirmed', 'cancelled']).default('pending'),
  reference_code: z.string().max(120).nullable().optional(),
  campaign_id: z.string().uuid().nullable().optional(),
  amount_cents: z.number().int(),
  currency: z.string().min(3).max(8).default('BRL'),
  description: z.string().min(3).max(500)
});

financialRouter.get('/summary', async (req, res, next) => {
  try {
    const fromDate = typeof req.query.from === 'string' && req.query.from ? req.query.from : null;
    const toDate = typeof req.query.to === 'string' && req.query.to ? req.query.to : null;

    const conditions: string[] = [];
    const params: unknown[] = [];
    if (fromDate) {
      params.push(fromDate);
      conditions.push(`created_at >= $${params.length}::date`);
    }
    if (toDate) {
      params.push(toDate);
      conditions.push(`created_at < ($${params.length}::date + INTERVAL '1 day')`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const aggRes = await query<{
      monetag_confirmed_cents: string;
      monetag_pending_cents: string;
      own_confirmed_cents: string;
      own_pending_cents: string;
      payouts_confirmed_cents: string;
    }>(
      `SELECT
         COALESCE(SUM(amount_cents) FILTER (WHERE source = 'monetag' AND status = 'confirmed'), 0)::text AS monetag_confirmed_cents,
         COALESCE(SUM(amount_cents) FILTER (WHERE source = 'monetag' AND status = 'pending'), 0)::text AS monetag_pending_cents,
         COALESCE(SUM(amount_cents) FILTER (WHERE source = 'own_campaign' AND status = 'confirmed'), 0)::text AS own_confirmed_cents,
         COALESCE(SUM(amount_cents) FILTER (WHERE source = 'own_campaign' AND status = 'pending'), 0)::text AS own_pending_cents,
         COALESCE(SUM(amount_cents) FILTER (WHERE source = 'payout' AND status = 'confirmed'), 0)::text AS payouts_confirmed_cents
       FROM transactions ${whereSql}`,
      params
    );

    const txRes = await query(
      `SELECT t.*, c.title AS campaign_title
       FROM transactions t
       LEFT JOIN campaigns c ON c.id = t.campaign_id
       ${whereSql ? whereSql.replace(/created_at/g, 't.created_at') : ''}
       ORDER BY t.created_at DESC
       LIMIT 200`,
      params
    );

    const monetagReportedRes = await query<{ total_cents: string; currency: string | null }>(
      `SELECT COALESCE(SUM(revenue_cents), 0)::text AS total_cents, MAX(currency) AS currency FROM monetag_reports`
    );

    const providersRes = await query<{ value_json: Record<string, unknown> }>(
      `SELECT value_json FROM settings WHERE key = 'payment_providers'`
    );

    const agg = aggRes.rows[0];
    res.json({
      summary: {
        monetag_confirmed_cents: Number(agg?.monetag_confirmed_cents ?? 0),
        monetag_pending_cents: Number(agg?.monetag_pending_cents ?? 0),
        monetag_reported_panel_cents: Number(monetagReportedRes.rows[0]?.total_cents ?? 0),
        monetag_reported_currency: monetagReportedRes.rows[0]?.currency ?? 'USD',
        own_confirmed_cents: Number(agg?.own_confirmed_cents ?? 0),
        own_pending_cents: Number(agg?.own_pending_cents ?? 0),
        payouts_confirmed_cents: Number(agg?.payouts_confirmed_cents ?? 0)
      },
      payment_providers: providersRes.rows[0]?.value_json ?? {},
      transactions: txRes.rows
    });
  } catch (err) {
    next(err);
  }
});

financialRouter.post('/transactions', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const body = transactionSchema.parse(req.body);
    const confirmedAt = body.status === 'confirmed' ? new Date().toISOString() : null;
    const result = await query(
      `INSERT INTO transactions (source, status, reference_code, campaign_id, amount_cents, currency, description, confirmed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        body.source,
        body.status,
        body.reference_code?.trim() || null,
        body.campaign_id ?? null,
        body.amount_cents,
        body.currency.toUpperCase(),
        body.description.trim(),
        confirmedAt
      ]
    );
    await recordSystemLog('info', 'financial.transaction', `Transação registrada (${body.source} / ${body.status})`, {
      adminId: req.admin!.id,
      amount_cents: body.amount_cents
    });
    res.status(201).json({ transaction: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

financialRouter.post('/transactions/:id/status', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const { status } = z.object({ status: z.enum(['pending', 'confirmed', 'cancelled']) }).parse(req.body);
    const result = await query(
      `UPDATE transactions
       SET status = $1,
           confirmed_at = CASE WHEN $1 = 'confirmed' THEN NOW() ELSE confirmed_at END
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: 'Transação não encontrada.' });
      return;
    }
    res.json({ transaction: result.rows[0] });
  } catch (err) {
    next(err);
  }
});
