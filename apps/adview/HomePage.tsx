import type { PublicAdviewPayload } from '@adflow/shared';
import { Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { AdCard } from '../components/AdCard';
import { MonetagDirectLinkSection } from '../components/MonetagManager';
import { VideoPlayer, type PlaylistVideoEntry } from '../components/VideoPlayer';

interface HomePageProps {
  data: PublicAdviewPayload | null;
  loading: boolean;
  error: string | null;
}

export function HomePage({ data, loading, error }: HomePageProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-80 animate-pulse rounded-2xl border border-[#1e294b] bg-[#0b1022]" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl border border-[#1e294b] bg-[#0b1022]" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#1e294b] bg-[#0b1022]" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#1e294b] bg-[#0b1022]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-8 text-center">
        <h2 className="text-lg font-bold text-white">Serviço temporariamente indisponível</h2>
        <p className="mt-2 text-sm text-rose-200/80">
          {error || 'Não foi possível conectar ao serviço de entrega de campanhas no momento.'}
        </p>
      </div>
    );
  }

  const videoSpace = data.own_spaces.find((s) => s.placement === 'hero_video');
  const gridSpace = data.own_spaces.find((s) => s.placement === 'grid_top');

  const videoEntries: PlaylistVideoEntry[] = [];
  const cardEntries: PlaylistVideoEntry[] = [];

  for (const item of data.own_campaigns) {
    for (const ad of item.ads) {
      if (ad.format === 'video') {
        videoEntries.push({ ad, campaign: item.campaign });
      } else {
        cardEntries.push({ ad, campaign: item.campaign });
      }
    }
  }

  // Caso existam apenas vídeos, mostra também os vídeos em cards secundários na grade imediata
  const gridDisplayEntries = cardEntries.length > 0 ? cardEntries : videoEntries;

  return (
    <div className="space-y-10">
      <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300">
            <Sparkles className="h-3.5 w-3.5" />
            Publicidade Organizada e Transparente
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Campanhas em Destaque
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Explore anúncios autorizados, apresentações em vídeo de marcas parceiras e acesso direto aos sites oficiais
            dos anunciantes.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="rounded-lg border border-[#1e294b] bg-[#0b1022] px-3 py-2">
            <strong className="text-white">{data.own_campaigns.length}</strong> campanhas ativas
          </span>
        </div>
      </section>

      {/* Player principal em destaque */}
      <VideoPlayer entries={videoEntries} adSpaceId={videoSpace?.id ?? null} />

      {/* Grade imediata de campanhas disponíveis */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white">Anúncios Disponíveis Agora</h2>
          </div>
          <span className="text-xs text-slate-400">Exibição direta sem busca por categorias</span>
        </div>

        {gridDisplayEntries.length === 0 ? (
          <div className="rounded-2xl border border-[#1e294b] bg-[#0b1022] p-8 text-center text-sm text-slate-400">
            Nenhuma campanha própria publicada neste instante. Novos anunciantes aprovados no ADFLOW ficam disponíveis
            aqui imediatamente.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gridDisplayEntries.map((entry) => (
              <AdCard
                key={entry.ad.id}
                ad={entry.ad}
                campaign={entry.campaign}
                adSpaceId={gridSpace?.id ?? null}
              />
            ))}
          </div>
        )}
      </section>

      {/* Espaço dedicado exclusivamente a Direct Links oficiais Monetag (separado das campanhas próprias) */}
      <MonetagDirectLinkSection monetag={data.monetag} />

      {/* Conteúdo editorial original do ADVIEW */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-[#1e294b] bg-[#0b1022]/80 p-6 md:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            Curadoria de Anunciantes
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Todas as campanhas próprias passam por revisão administrativa e validação técnica de URL antes de serem
            publicadas na vitrine pública.
          </p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Sparkles className="h-4 w-4 text-purple-400" />
            Experiência Sem Atrito
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Interface escura rápida, adaptada para computadores e celulares, respeitando as preferências de áudio e
            navegação do visitante.
          </p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Layers className="h-4 w-4 text-blue-400" />
            Separação de Redes
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Espaços gerenciados por parceiros oficiais (como a Monetag) operam de forma isolada e transparente em
            conformidade com as diretrizes da rede.
          </p>
        </div>
      </section>
    </div>
  );
}
