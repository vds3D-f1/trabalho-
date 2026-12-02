import { useEffect, useRef } from 'react';
import type { AdItem, Campaign } from '@adflow/shared';
import { ExternalLink, Globe } from 'lucide-react';
import { trackPublicAdEvent } from '../lib/api';

interface AdCardProps {
  ad: AdItem;
  campaign: Pick<Campaign, 'id' | 'title' | 'advertiser_name' | 'advertiser_website' | 'advertiser_description' | 'priority'>;
  adSpaceId?: string | null;
}

export function AdCard({ ad, campaign, adSpaceId }: AdCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const impressionTracked = useRef(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || impressionTracked.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !impressionTracked.current) {
            impressionTracked.current = true;
            void trackPublicAdEvent({
              adId: ad.id,
              campaignId: campaign.id,
              adSpaceId,
              eventType: 'impression'
            });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ad.id, campaign.id, adSpaceId]);

  const handleClick = () => {
    void trackPublicAdEvent({
      adId: ad.id,
      campaignId: campaign.id,
      adSpaceId,
      eventType: 'click'
    });
  };

  return (
    <article
      ref={cardRef}
      className="animate-fade-up group flex flex-col overflow-hidden rounded-2xl border border-[#1e294b] bg-[#0b1022] transition duration-300 hover:-translate-y-1 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-950/30"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#070b18]">
        {ad.format === 'video' ? (
          <img
            src={ad.thumbnail_url || ad.media_url}
            alt={ad.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <img
            src={ad.media_url}
            alt={ad.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        <span className="absolute left-3 top-3 rounded-full border border-indigo-400/30 bg-[#050711]/85 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 backdrop-blur">
          Patrocinado • {campaign.advertiser_name}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-white">{ad.title}</h3>
          <p className="line-clamp-3 text-sm text-slate-300">
            {ad.description || campaign.advertiser_description || campaign.title}
          </p>
        </div>

        <div className="space-y-3 border-t border-[#1e294b]/80 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Globe className="h-3.5 w-3.5 text-purple-400" />
            <span className="truncate">{campaign.advertiser_website}</span>
          </div>

          <a
            href={ad.destination_url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={handleClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600/90 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-600"
          >
            <span>{ad.cta_label || 'Visitar Anunciante'}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}
