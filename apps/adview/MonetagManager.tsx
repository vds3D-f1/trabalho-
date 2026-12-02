import { useEffect, useRef } from 'react';
import { extractMonetagMetaContent, type PublicAdviewPayload } from '@adflow/shared';
import { ExternalLink, Shield } from 'lucide-react';

interface MonetagManagerProps {
  monetag: PublicAdviewPayload['monetag'];
}

export function MonetagHeadAndScripts({ monetag }: MonetagManagerProps) {
  const injectedSpaceIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!monetag.is_enabled) return;

    // 1. Meta tag oficial de verificação Monetag (sem modificações)
    const metaContent = extractMonetagMetaContent(monetag.verification_meta_tag);
    if (metaContent) {
      let metaEl = document.querySelector<HTMLMetaElement>('meta[name="monetag"]');
      if (!metaEl) {
        metaEl = document.createElement('meta');
        metaEl.name = 'monetag';
        document.head.appendChild(metaEl);
      }
      if (metaEl.content !== metaContent) {
        metaEl.content = metaContent;
      }
    }

    // 2. Service Worker oficial (/sw.js) se configurado no ADFLOW
    if (monetag.has_sw_file && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silencioso caso o navegador bloqueie ou ainda esteja em configuração
      });
    }

    // 3. Injeção intacta dos scripts oficiais das zonas Monetag ativas
    for (const space of monetag.spaces) {
      if (space.format === 'monetag_direct_link') continue;
      if (!space.monetag_script_html || injectedSpaceIds.current.has(space.id)) continue;

      const template = document.createElement('template');
      template.innerHTML = space.monetag_script_html.trim();

      const scriptNodes = template.content.querySelectorAll('script');
      if (scriptNodes.length === 0) continue;

      const targetContainer = space.placement === 'global_head' ? document.head : document.body;

      scriptNodes.forEach((sourceScript) => {
        const realScript = document.createElement('script');
        realScript.setAttribute('data-adview-monetag-space', space.id);
        for (const attr of Array.from(sourceScript.attributes)) {
          realScript.setAttribute(attr.name, attr.value);
        }
        if (sourceScript.textContent) {
          realScript.textContent = sourceScript.textContent;
        }
        targetContainer.appendChild(realScript);
      });

      injectedSpaceIds.current.add(space.id);
    }
  }, [monetag]);

  return null;
}

export function MonetagDirectLinkSection({ monetag }: MonetagManagerProps) {
  if (!monetag.is_enabled) return null;

  const directLinks = monetag.spaces.filter(
    (s) => s.format === 'monetag_direct_link' && s.monetag_direct_url
  );

  if (directLinks.length === 0) return null;

  return (
    <section className="rounded-2xl border border-[#23315c] bg-[#0b1022]/90 p-6">
      <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
        <Shield className="h-4 w-4 text-purple-400" />
        <span>Parceiro Publicitário Oficial (Monetag)</span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {directLinks.map((space) => (
          <div
            key={space.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-[#1e294b] bg-[#101730] p-4 sm:flex-row sm:items-center"
          >
            <div>
              <h3 className="text-sm font-bold text-white">{space.name}</h3>
              <p className="text-xs text-slate-400">
                Link patrocinado oficial fornecido pela rede Monetag.
              </p>
            </div>
            <a
              href={space.monetag_direct_url!}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-purple-500"
            >
              <span>Acessar Oferta Oficial</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
