import { useEffect, useRef, useState } from 'react';
import type { AdItem, Campaign } from '@adflow/shared';
import { ExternalLink, Pause, Play, SkipForward, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { trackPublicAdEvent } from '../lib/api';

export interface PlaylistVideoEntry {
  ad: AdItem;
  campaign: Pick<Campaign, 'id' | 'title' | 'advertiser_name' | 'advertiser_website' | 'advertiser_description' | 'priority'>;
}

interface VideoPlayerProps {
  entries: PlaylistVideoEntry[];
  adSpaceId?: string | null;
}

export function VideoPlayer({ entries, adSpaceId }: VideoPlayerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackedStartIds = useRef<Set<string>>(new Set());

  const safeIndex = entries.length > 0 ? activeIndex % entries.length : 0;
  const current = entries[safeIndex];

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !current) return;

    // Respeita regras dos navegadores: autoplay só é tentado com muted=true
    video.muted = isMuted;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [safeIndex, current?.ad.id]);

  if (!current) {
    return (
      <section className="animate-fade-up rounded-2xl border border-[#1e294b] bg-gradient-to-br from-[#0b1022] to-[#111834] p-8 text-center shadow-2xl">
        <div className="mx-auto max-w-xl space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-purple-600/20 text-purple-300">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-white">Espaço de Vídeo em Destaque</h2>
          <p className="text-sm text-slate-400">
            Nenhuma campanha de vídeo própria está ativa no momento. Assim que uma campanha de vídeo for aprovada no
            painel administrativo, ela aparecerá automaticamente aqui.
          </p>
        </div>
      </section>
    );
  }

  const handleNext = () => {
    if (entries.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % entries.length);
  };

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
    }
  };

  const handleVideoPlayEvent = () => {
    setIsPlaying(true);
    if (!trackedStartIds.current.has(current.ad.id)) {
      trackedStartIds.current.add(current.ad.id);
      void trackPublicAdEvent({
        adId: current.ad.id,
        campaignId: current.campaign.id,
        adSpaceId,
        eventType: 'video_start'
      });
    }
  };

  const handleVideoEnded = () => {
    void trackPublicAdEvent({
      adId: current.ad.id,
      campaignId: current.campaign.id,
      adSpaceId,
      eventType: 'video_complete'
    });
    if (entries.length > 1) {
      handleNext();
    } else {
      setIsPlaying(false);
    }
  };

  const handleVisitClick = () => {
    void trackPublicAdEvent({
      adId: current.ad.id,
      campaignId: current.campaign.id,
      adSpaceId,
      eventType: 'click'
    });
  };

  return (
    <section className="animate-fade-up overflow-hidden rounded-2xl border border-[#23315c] bg-[#0b1022] shadow-2xl shadow-purple-950/30">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="relative bg-black lg:col-span-8">
          <video
            key={current.ad.id}
            ref={videoRef}
            src={current.ad.media_url}
            poster={current.ad.thumbnail_url || undefined}
            playsInline
            muted={isMuted}
            controls={false}
            preload="metadata"
            onPlay={handleVideoPlayEvent}
            onPause={() => setIsPlaying(false)}
            onEnded={handleVideoEnded}
            className="aspect-video w-full object-cover"
          />

          <div className="absolute left-4 top-4 flex items-center gap-2">
            <span className="rounded-full border border-purple-500/40 bg-[#050711]/80 px-3 py-1 text-xs font-semibold text-purple-300 backdrop-blur">
              Campanha em Vídeo • {safeIndex + 1}/{entries.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1e294b] bg-[#070b18]/95 px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayPause}
                className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-purple-500"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pausar' : 'Reproduzir'}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#25335c] bg-[#101730] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-purple-500/50"
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5 text-amber-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
                {isMuted ? 'Ativar Som' : 'Som Ativo'}
              </button>

              {entries.length > 1 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#25335c] bg-[#101730] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Próximo Anúncio
                </button>
              )}
            </div>

            <span className="text-xs text-slate-400">
              Reprodução sequencial em conformidade com o navegador
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 p-6 lg:col-span-4">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              Anunciante Verificado
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-400">
                {current.campaign.advertiser_name}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white">{current.ad.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {current.ad.description || current.campaign.advertiser_description || current.campaign.title}
              </p>
            </div>

            {entries.length > 1 && (
              <div className="space-y-2 border-t border-[#1e294b] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Fila de Campanhas ({entries.length})
                </p>
                <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {entries.map((entry, idx) => (
                    <button
                      key={entry.ad.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                        idx === safeIndex
                          ? 'border border-purple-500/50 bg-purple-600/20 text-white'
                          : 'border border-transparent bg-[#101730]/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="truncate font-medium">{entry.ad.title}</span>
                      <span className="ml-2 shrink-0 text-[11px] text-slate-400">{entry.campaign.advertiser_name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <a
              href={current.ad.destination_url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={handleVisitClick}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-purple-900/40 transition hover:from-indigo-500 hover:to-purple-500"
            >
              <span>{current.ad.cta_label || 'Visitar Anunciante'}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
            <p className="text-center text-[11px] text-slate-500">
              Site oficial: {current.campaign.advertiser_website}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
