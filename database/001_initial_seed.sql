-- Configurações globais iniciais (sem dados fictícios)
INSERT INTO settings (key, value_json, description)
VALUES
  (
    'adview_branding',
    '{"siteName":"ADVIEW","tagline":"Vitrine Direta de Publicidade e Campanhas Verificadas","contactEmail":"contato@seudominio.com","autoplayMutedSequential":true}'::jsonb,
    'Identidade pública e comportamento legítimo do player do ADVIEW'
  ),
  (
    'ivt_protection',
    '{"maxEventsPerIpPerMinute":30,"dedupeWindowSeconds":20,"requireValidUserAgent":true}'::jsonb,
    'Limites de auditoria contra tráfego inválido (IVT)'
  ),
  (
    'payment_providers',
    '{"pix":{"enabled":false,"label":"PIX / Banco (Configuração Manual)"},"stripe":{"enabled":false,"label":"Stripe (Aguardando Credenciais)"},"paypal":{"enabled":false,"label":"PayPal (Aguardando Credenciais)"}}'::jsonb,
    'Estrutura preparada para provedores de pagamento autorizados'
  )
ON CONFLICT (key) DO NOTHING;

-- Integração Monetag inicial (desativada até inserção dos códigos oficiais no ADFLOW)
INSERT INTO integrations (provider, is_enabled, config_json, last_verification_ok, last_verification_message)
VALUES (
  'monetag',
  FALSE,
  '{"siteDomain":"","verificationMethod":"meta_tag","verificationMetaTag":"","swJsContent":"","apiEndpointUrl":""}'::jsonb,
  FALSE,
  'Aguardando configuração oficial da conta Monetag no ADFLOW.'
)
ON CONFLICT (provider) DO NOTHING;

-- Espaços publicitários estruturais (espaços Monetag iniciam inativos até cadastro de Zone ID e script oficial)
INSERT INTO ad_spaces (slug, name, description, source, format, placement, is_active, verification_status)
VALUES
  (
    'adview-hero-video',
    'Player Principal de Campanhas Próprias',
    'Espaço em destaque no topo do ADVIEW para campanhas de vídeo próprias aprovadas.',
    'own_campaign',
    'video',
    'hero_video',
    TRUE,
    'verified'
  ),
  (
    'adview-featured-grid',
    'Grade Imediata de Campanhas',
    'Exibição direta e organizada de anúncios próprios autorizados na página inicial.',
    'own_campaign',
    'featured_card',
    'grid_top',
    TRUE,
    'verified'
  ),
  (
    'monetag-multitag-global',
    'Monetag MultiTag (Global)',
    'Espaço reservado para o script oficial MultiTag da sua conta Monetag.',
    'monetag',
    'monetag_multitag',
    'global_head',
    FALSE,
    'unverified'
  ),
  (
    'monetag-inpage-push',
    'Monetag In-Page Push',
    'Espaço reservado para o código oficial In-Page Push da Monetag.',
    'monetag',
    'monetag_in_page_push',
    'global_body',
    FALSE,
    'unverified'
  ),
  (
    'monetag-vignette',
    'Monetag Vignette Banner',
    'Espaço reservado para o código oficial Vignette Banner da Monetag.',
    'monetag',
    'monetag_vignette',
    'global_body',
    FALSE,
    'unverified'
  ),
  (
    'monetag-direct-link',
    'Monetag Direct Link / SmartLink',
    'Espaço reservado para URL oficial SmartLink/Direct Link da Monetag.',
    'monetag',
    'monetag_direct_link',
    'direct_link',
    FALSE,
    'unverified'
  )
ON CONFLICT (slug) DO NOTHING;
