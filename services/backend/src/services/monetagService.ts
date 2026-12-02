import { extractMonetagMetaContent, type MonetagIntegrationConfig } from '@adflow/shared';
import { query } from '../config/database.js';
import { env } from '../config/env.js';
import { encryptSecret } from '../utils/crypto.js';

interface IntegrationRow {
  id: string;
  provider: 'monetag';
  is_enabled: boolean;
  config_json: {
    siteDomain?: string;
    verificationMethod?: 'meta_tag' | 'sw_file';
    verificationMetaTag?: string;
    swJsContent?: string;
    apiEndpointUrl?: string | null;
  };
  secret_encrypted: string | null;
  last_verification_check_at: string | null;
  last_verification_ok: boolean;
  last_verification_message: string | null;
  updated_at: string;
}

export async function getMonetagConfig(): Promise<MonetagIntegrationConfig> {
  const res = await query<IntegrationRow>(
    `SELECT * FROM integrations WHERE provider = 'monetag' LIMIT 1`
  );
  const row = res.rows[0];
  if (!row) {
    throw new Error('Registro de integração Monetag não encontrado. Execute npm run db:seed.');
  }

  return {
    id: row.id,
    provider: 'monetag',
    is_enabled: row.is_enabled,
    site_domain: row.config_json.siteDomain ?? '',
    verification_method: row.config_json.verificationMethod ?? 'meta_tag',
    verification_meta_tag: row.config_json.verificationMetaTag ?? '',
    sw_js_content: row.config_json.swJsContent ?? '',
    api_endpoint_url: row.config_json.apiEndpointUrl ?? null,
    has_api_token: Boolean(row.secret_encrypted),
    last_verification_check_at: row.last_verification_check_at,
    last_verification_ok: row.last_verification_ok,
    last_verification_message: row.last_verification_message,
    updated_at: row.updated_at
  };
}

export async function updateMonetagConfig(payload: {
  is_enabled: boolean;
  site_domain: string;
  verification_method: 'meta_tag' | 'sw_file';
  verification_meta_tag: string;
  sw_js_content: string;
  api_endpoint_url: string | null;
  api_token?: string;
}): Promise<MonetagIntegrationConfig> {
  const existing = await query<{ secret_encrypted: string | null }>(
    `SELECT secret_encrypted FROM integrations WHERE provider = 'monetag'`
  );

  let nextSecret = existing.rows[0]?.secret_encrypted ?? null;
  if (payload.api_token !== undefined) {
    nextSecret = payload.api_token.trim() ? encryptSecret(payload.api_token.trim()) : null;
  }

  const configJson = {
    siteDomain: payload.site_domain.trim(),
    verificationMethod: payload.verification_method,
    verificationMetaTag: payload.verification_meta_tag.trim(),
    swJsContent: payload.sw_js_content,
    apiEndpointUrl: payload.api_endpoint_url?.trim() || null
  };

  await query(
    `UPDATE integrations
     SET is_enabled = $1,
         config_json = $2::jsonb,
         secret_encrypted = $3,
         updated_at = NOW()
     WHERE provider = 'monetag'`,
    [payload.is_enabled, JSON.stringify(configJson), nextSecret]
  );

  return getMonetagConfig();
}

export interface MonetagVerificationResult {
  ok: boolean;
  checkedAt: string;
  adviewReachable: boolean;
  metaTagConfigured: boolean;
  metaTagFoundInAdview: boolean;
  swJsConfigured: boolean;
  swJsEndpointOk: boolean;
  activeMonetagSpaces: number;
  spacesWithCode: number;
  summary: string;
}

export async function verifyMonetagInstallation(targetAdviewUrl?: string): Promise<MonetagVerificationResult> {
  const config = await getMonetagConfig();
  const baseUrl = (targetAdviewUrl || env.ADVIEW_URL).replace(/\/+$/, '');
  const checkedAt = new Date().toISOString();

  const spacesRes = await query<{
    id: string;
    is_active: boolean;
    format: string;
    monetag_zone_id: string | null;
    monetag_script_html: string | null;
    monetag_direct_url: string | null;
  }>(
    `SELECT id, is_active, format, monetag_zone_id, monetag_script_html, monetag_direct_url
     FROM ad_spaces WHERE source = 'monetag'`
  );

  const activeSpaces = spacesRes.rows.filter((s) => s.is_active);
  const spacesWithCode = activeSpaces.filter((s) => {
    if (s.format === 'monetag_direct_link') {
      return Boolean(s.monetag_direct_url && s.monetag_direct_url.trim().length > 0);
    }
    return Boolean(s.monetag_script_html && s.monetag_script_html.trim().length > 0);
  }).length;

  const expectedMetaContent = extractMonetagMetaContent(config.verification_meta_tag);
  const metaTagConfigured = Boolean(expectedMetaContent);
  const swJsConfigured = config.sw_js_content.trim().length > 0;

  let adviewReachable = false;
  let metaTagFoundInAdview = false;
  let swJsEndpointOk = false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(baseUrl, { signal: controller.signal });
    clearTimeout(timer);
    adviewReachable = res.ok;
    if (res.ok && expectedMetaContent) {
      const html = await res.text();
      metaTagFoundInAdview = html.includes(expectedMetaContent);
    }
  } catch {
    adviewReachable = false;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const swRes = await fetch(`${env.API_PUBLIC_URL.replace(/\/+$/, '')}/api/public/sw.js`, {
      signal: controller.signal
    });
    clearTimeout(timer);
    swJsEndpointOk = swRes.ok && swJsConfigured;
  } catch {
    swJsEndpointOk = false;
  }

  const verificationMethodOk =
    config.verification_method === 'meta_tag' ? metaTagConfigured : swJsConfigured && swJsEndpointOk;
  const ok = config.is_enabled && verificationMethodOk && adviewReachable && spacesWithCode > 0;

  let summary = '';
  if (!config.is_enabled) {
    summary = 'Integração Monetag desativada no ADFLOW.';
  } else if (!verificationMethodOk) {
    summary =
      config.verification_method === 'meta_tag'
        ? 'Meta tag oficial da Monetag ainda não configurada corretamente.'
        : 'Conteúdo oficial do sw.js não configurado ou endpoint indisponível.';
  } else if (!adviewReachable) {
    summary = `ADVIEW inacessível em ${baseUrl} durante a verificação técnica.`;
  } else if (spacesWithCode === 0) {
    summary = 'Nenhum espaço Monetag ativo possui script oficial ou Direct Link cadastrado.';
  } else {
    summary = 'Configuração técnica Monetag válida e pronta para veiculação no ADVIEW.';
  }

  await query(
    `UPDATE integrations
     SET last_verification_check_at = NOW(),
         last_verification_ok = $1,
         last_verification_message = $2
     WHERE provider = 'monetag'`,
    [ok, summary]
  );

  // Atualiza status dos espaços Monetag
  for (const space of spacesRes.rows) {
    const hasOfficialCode =
      space.format === 'monetag_direct_link'
        ? Boolean(space.monetag_direct_url?.trim())
        : Boolean(space.monetag_script_html?.trim());

    const status = !space.is_active ? 'unverified' : hasOfficialCode ? 'verified' : 'error';
    await query(
      `UPDATE ad_spaces
       SET verification_status = $1,
           last_verified_at = NOW(),
           updated_at = NOW()
       WHERE id = $2`,
      [status, space.id]
    );
  }

  return {
    ok,
    checkedAt,
    adviewReachable,
    metaTagConfigured,
    metaTagFoundInAdview,
    swJsConfigured,
    swJsEndpointOk,
    activeMonetagSpaces: activeSpaces.length,
    spacesWithCode,
    summary
  };
}
