import { query } from '../config/database.js';
import { sha256Hex } from '../utils/crypto.js';

export interface IvtCheckInput {
  adId: string | null;
  campaignId: string | null;
  eventType: 'impression' | 'video_start' | 'video_complete' | 'click';
  ipAddress: string;
  userAgent: string;
  visitorToken: string;
}

export interface IvtCheckResult {
  isValid: boolean;
  ivtReason: string | null;
  ipHash: string;
  visitorHash: string;
}

const BOT_UA_PATTERN =
  /(bot|crawler|spider|headless|phantomjs|selenium|puppeteer|playwright|curl|wget|python-requests|httpclient|axios|node-fetch|go-http-client)/i;

interface IvtSettings {
  maxEventsPerIpPerMinute: number;
  dedupeWindowSeconds: number;
  requireValidUserAgent: boolean;
}

async function loadIvtSettings(): Promise<IvtSettings> {
  const res = await query<{ value_json: Partial<IvtSettings> }>(
    `SELECT value_json FROM settings WHERE key = 'ivt_protection'`
  );
  const raw = res.rows[0]?.value_json ?? {};
  return {
    maxEventsPerIpPerMinute: Number(raw.maxEventsPerIpPerMinute ?? 30),
    dedupeWindowSeconds: Number(raw.dedupeWindowSeconds ?? 20),
    requireValidUserAgent: Boolean(raw.requireValidUserAgent ?? true)
  };
}

export async function evaluateEventValidity(input: IvtCheckInput): Promise<IvtCheckResult> {
  const ipHash = sha256Hex(input.ipAddress || 'unknown');
  const visitorHash = sha256Hex(`${input.visitorToken}|${input.userAgent}`);
  const settings = await loadIvtSettings();

  if (settings.requireValidUserAgent && (!input.userAgent || input.userAgent.trim().length < 10)) {
    return { isValid: false, ivtReason: 'user_agent_ausente_ou_curto', ipHash, visitorHash };
  }

  if (BOT_UA_PATTERN.test(input.userAgent)) {
    return { isValid: false, ivtReason: 'user_agent_automatizado', ipHash, visitorHash };
  }

  // Limite de eventos por IP no último minuto
  const ipRateRes = await query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM valid_views
     WHERE ip_hash = $1 AND created_at >= NOW() - INTERVAL '1 minute'`,
    [ipHash]
  );
  const eventsLastMinute = Number(ipRateRes.rows[0]?.total ?? 0);
  if (eventsLastMinute >= settings.maxEventsPerIpPerMinute) {
    return { isValid: false, ivtReason: 'excesso_eventos_por_ip', ipHash, visitorHash };
  }

  // Deduplicação na janela configurada para o mesmo visitante/anúncio/evento
  if (input.adId) {
    const dedupeRes = await query<{ id: string }>(
      `SELECT id
       FROM valid_views
       WHERE visitor_hash = $1
         AND ad_id = $2
         AND event_type = $3
         AND is_valid = TRUE
         AND created_at >= NOW() - ($4::text || ' seconds')::interval
       LIMIT 1`,
      [visitorHash, input.adId, input.eventType, String(settings.dedupeWindowSeconds)]
    );
    if (dedupeRes.rowCount && dedupeRes.rowCount > 0) {
      return { isValid: false, ivtReason: 'evento_duplicado_janela_curta', ipHash, visitorHash };
    }
  }

  // Verifica limite diário da campanha para impressões
  if (input.campaignId && input.eventType === 'impression') {
    const campRes = await query<{ daily_limit_views: number | null; today_views: string }>(
      `SELECT c.daily_limit_views,
              (SELECT COUNT(*)::text FROM valid_views vv
               WHERE vv.campaign_id = c.id
                 AND vv.event_type = 'impression'
                 AND vv.is_valid = TRUE
                 AND vv.created_at >= DATE_TRUNC('day', NOW())) AS today_views
       FROM campaigns c
       WHERE c.id = $1`,
      [input.campaignId]
    );
    const row = campRes.rows[0];
    if (row?.daily_limit_views && Number(row.today_views) >= row.daily_limit_views) {
      return { isValid: false, ivtReason: 'limite_diario_campanha_atingido', ipHash, visitorHash };
    }
  }

  return { isValid: true, ivtReason: null, ipHash, visitorHash };
}
