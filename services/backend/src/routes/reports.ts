import { Router } from 'express';
import { query } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

reportsRouter.get('/summary', async (req, res, next) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days ?? 14), 1), 90);

    const internalDailyRes = await query(
      `SELECT TO_CHAR(DATE_TRUNC('day', created_at), 'YYYY-MM-DD') AS day,
              COUNT(*) FILTER (WHERE is_valid = TRUE AND event_type = 'impression')::int AS valid_impressions,
              COUNT(*) FILTER (WHERE is_valid = TRUE AND event_type = 'video_start')::int AS video_starts,
              COUNT(*) FILTER (WHERE is_valid = TRUE AND event_type = 'video_complete')::int AS video_completes,
              COUNT(*) FILTER (WHERE is_valid = TRUE AND event_type = 'click')::int AS valid_clicks,
              COUNT(*) FILTER (WHERE is_valid = FALSE)::int AS ivt_blocked
       FROM valid_views
       WHERE created_at >= NOW() - ($1::text || ' days')::interval
       GROUP BY DATE_TRUNC('day', created_at)
       ORDER BY day ASC`,
      [String(days)]
    );

    const campaignBreakdownRes = await query(
      `SELECT c.id, c.title, c.advertiser_name, c.status,
              COUNT(vv.id) FILTER (WHERE vv.is_valid = TRUE AND vv.event_type = 'impression')::int AS impressions,
              COUNT(vv.id) FILTER (WHERE vv.is_valid = TRUE AND vv.event_type = 'click')::int AS clicks
       FROM campaigns c
       LEFT JOIN valid_views vv ON vv.campaign_id = c.id AND vv.created_at >= NOW() - ($1::text || ' days')::interval
       GROUP BY c.id
       ORDER BY impressions DESC, c.created_at DESC`,
      [String(days)]
    );

    const monetagOfficialRes = await query(
      `SELECT TO_CHAR(report_date, 'YYYY-MM-DD') AS day,
              SUM(impressions)::int AS impressions,
              SUM(clicks)::int AS clicks,
              SUM(revenue_cents)::int AS revenue_cents,
              MAX(currency) AS currency
       FROM monetag_reports
       WHERE report_date >= CURRENT_DATE - ($1::int)
       GROUP BY report_date
       ORDER BY report_date ASC`,
      [days]
    );

    res.json({
      days,
      internal_daily: internalDailyRes.rows,
      campaign_breakdown: campaignBreakdownRes.rows,
      monetag_official_daily: monetagOfficialRes.rows
    });
  } catch (err) {
    next(err);
  }
});
