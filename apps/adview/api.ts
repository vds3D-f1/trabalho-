import type { PublicAdviewPayload } from '@adflow/shared';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

function getOrCreateVisitorToken(): string {
  const storageKey = 'adview_visitor_token';
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(storageKey, generated);
    return generated;
  } catch {
    return `ephemeral_${Date.now()}`;
  }
}

export async function fetchPublicAdviewData(): Promise<PublicAdviewPayload> {
  const res = await fetch(`${API_BASE}/api/public/adview`, {
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) {
    throw new Error(`Falha ao carregar campanhas (${res.status})`);
  }
  return (await res.json()) as PublicAdviewPayload;
}

export async function trackPublicAdEvent(input: {
  adId?: string | null;
  campaignId?: string | null;
  adSpaceId?: string | null;
  eventType: 'impression' | 'video_start' | 'video_complete' | 'click';
  pagePath?: string;
}): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/public/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        ad_id: input.adId ?? null,
        campaign_id: input.campaignId ?? null,
        ad_space_id: input.adSpaceId ?? null,
        event_type: input.eventType,
        visitor_token: getOrCreateVisitorToken(),
        page_path: input.pagePath ?? window.location.pathname
      })
    });
  } catch {
    // Telemetria não bloqueia a experiência do visitante
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/api/public/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Não foi possível enviar sua mensagem.');
  }
  return (await res.json()) as { ok: boolean; id: string };
}
