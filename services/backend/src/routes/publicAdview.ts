import { Router } from 'express';
import { z } from 'zod';
import type { PublicAdviewPayload } from '@adflow/shared';
import { query } from '../config/database.js';
import { publicTelemetryRateLimiter } from '../middleware/rateLimiter.js';
import { evaluateEventValidity } from '../services/ivtService.js';
import { getMonetagConfig } from '../services/monetagService.js';
import { recordSystemLog } from '../utils/logger.js';

export const publicAdviewRouter = Router();

publicAdviewRouter.get('/adview', async (_req, res, next) => {
  try {
    const brandingRes = await query<{ value_json: { siteName?: string; tagline?: string } }>(
      `SELECT value_json FROM settings WHERE key = 'adview_branding'`
    );
    const branding = brandingRes.rows[0]?.value_json ?? {};

    const monetagConfig = await getMonetagConfig();

    const monetagSpacesRes = await query<{
      id: string;
      slug: string;
      name: string;
      format: PublicAdviewPayload['monetag']['spaces'][number]['format'];
      placement: PublicAdviewPayload['monetag']['spaces'][number]['placement'];
      monetag_zone_id: string | null;
      monetag_script_html: string | null;
      monetag_direct_url: string | null;
    }>(
      `SELECT id, slug, name, format, placement, monetag_zone_id, monetag_script_html, monetag_direct_url
       FROM ad_spaces
       WHERE source = 'monetag' AND is_active = TRUE
       ORDER BY created_at ASC`
    );

    const ownSpacesRes = await query<{
      id: string;
      slug: string;
      name: string;
      placement: PublicAdviewPayload['own_spaces'][number]['placement'];
      format: PublicAdviewPayload['own_spaces'][number]['format'];
    }>(
      `SELECT id, slug, name, placement, format
       FROM ad_spaces
       WHERE source = 'own_campaign' AND is_active = TRUE
       ORDER BY created_at ASC`
    );

    const campaignsRes = await query<{
      id: string;
      title: string;
      advertiser_name: string;
      advertiser_website: string;
      advertiser_description: string;
      priority: number;
    }>(
      `SELECT id, title, advertiser_name, advertiser_website, advertiser_description, priority
       FROM campaigns
       WHERE status = 'approved'
         AND (starts_at IS NULL OR starts_at <= NOW())
         AND (ends_at IS NULL OR ends_at >= NOW())
       ORDER BY priority DESC, created_at DESC`
    );

    const campaignIds = campaignsRes.rows.map((c) => c.id);
    const adsByCampaign = new Map<string, PublicAdviewPayload['own_campaigns'][number]['ads']>();

    if (campaignIds.length > 0) {
      const adsRes = await query<PublicAdviewPayload['own_campaigns'][number]['ads'][number]>(
        `SELECT *
         FROM ads
         WHERE campaign_id = ANY($1::uuid[]) AND is_active = TRUE
         ORDER BY display_order ASC, created_at ASC`,
        [campaignIds]
      );
      for (const ad of adsRes.rows) {
        const current = adsByCampaign.get(ad.campaign_id) ?? [];
        current.push(ad);
        adsByCampaign.set(ad.campaign_id, current);
      }
    }

    const payload: PublicAdviewPayload = {
      site_name: branding.siteName || 'ADVIEW',
      tagline: branding.tagline || 'Vitrine Direta de Publicidade e Campanhas Verificadas',
      monetag: {
        is_enabled: monetagConfig.is_enabled,
        verification_meta_tag: monetagConfig.verification_meta_tag,
        has_sw_file: monetagConfig.sw_js_content.trim().length > 0,
        spaces: monetagConfig.is_enabled ? monetagSpacesRes.rows : []
      },
      own_campaigns: campaignsRes.rows
        .map((c) => ({
          campaign: c,
          ads: adsByCampaign.get(c.id) ?? []
        }))
        .filter((item) => item.ads.length > 0),
      own_spaces: ownSpacesRes.rows
    };

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

publicAdviewRouter.get('/sw.js', async (_req, res, next) => {
  try {
    const config = await getMonetagConfig();
    if (!config.sw_js_content.trim()) {
      res.status(404).type('application/javascript').send('// Service Worker Monetag ainda não configurado no ADFLOW.');
      return;
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.type('application/javascript').send(config.sw_js_content);
  } catch (err) {
    next(err);
  }
});

const eventSchema = z.object({
  ad_id: z.string().uuid().nullable().optional(),
  campaign_id: z.string().uuid().nullable().optional(),
  ad_space_id: z.string().uuid().nullable().optional(),
  event_type: z.enum(['impression', 'video_start', 'video_complete', 'click']),
  visitor_token: z.string().min(6).max(128),
  page_path: z.string().max(255).default('/')
});

publicAdviewRouter.post('/events', publicTelemetryRateLimiter, async (req, res, next) => {
  try {
    const body = eventSchema.parse(req.body);
    const userAgent = String(req.headers['user-agent'] ?? '');
    const ipAddress = req.ip || req.socket.remoteAddress || '0.0.0.0';

    const check = await evaluateEventValidity({
      adId: body.ad_id ?? null,
      campaignId: body.campaign_id ?? null,
      eventType: body.event_type,
      ipAddress,
      userAgent,
      visitorToken: body.visitor_token
    });

    await query(
      `INSERT INTO valid_views (ad_id, campaign_id, ad_space_id, event_type, visitor_hash, ip_hash, user_agent, page_path, is_valid, ivt_reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        body.ad_id ?? null,
        body.campaign_id ?? null,
        body.ad_space_id ?? null,
        body.event_type,
        check.visitorHash,
        check.ipHash,
        userAgent.slice(0, 500),
        body.page_path,
        check.isValid,
        check.ivtReason
      ]
    );

    res.status(201).json({ recorded: true, valid: check.isValid });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  name: z.string().min(2).max(150),
  email: z.string().email().max(190),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(4000)
});

publicAdviewRouter.post('/contact', publicTelemetryRateLimiter, async (req, res, next) => {
  try {
    const body = contactSchema.parse(req.body);
    const result = await query<{ id: string }>(
      `INSERT INTO contact_messages (name, email, subject, message)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [body.name.trim(), body.email.toLowerCase().trim(), body.subject.trim(), body.message.trim()]
    );

    await recordSystemLog('info', 'adview.contact', `Nova mensagem de contato recebida: ${body.subject}`, {
      contactId: result.rows[0]?.id
    });

    res.status(201).json({ ok: true, id: result.rows[0]?.id });
  } catch (err) {
    next(err);
  }
});
