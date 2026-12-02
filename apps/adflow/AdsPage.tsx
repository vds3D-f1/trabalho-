import { useEffect, useState, type FormEvent } from 'react';
import type { AdItem, Campaign } from '@adflow/shared';
import { Plus, Power, Trash2 } from 'lucide-react';
import { adflowApi } from '../lib/api';

type AdRow = AdItem & {
  campaign_title: string;
  advertiser_name: string;
  campaign_status: string;
  valid_impressions: number;
  valid_clicks: number;
};

export function AdsPage() {
  const [ads, setAds] = useState<AdRow[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [campaignId, setCampaignId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<'video' | 'banner' | 'featured_card'>('video');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Visitar Anunciante');
  const [durationSeconds, setDurationSeconds] = useState(15);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [adsRes, campRes] = await Promise.all([adflowApi.getAds(), adflowApi.getCampaigns()]);
      setAds(adsRes.ads);
      setCampaigns(campRes.campaigns);
      if (!campaignId && campRes.campaigns[0]) {
        setCampaignId(campRes.campaigns[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar anúncios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adflowApi.createAd({
        campaign_id: campaignId,
        title,
        description,
        format,
        media_url: mediaUrl,
        thumbnail_url: thumbnailUrl.trim() || null,
        destination_url: destinationUrl,
        cta_label: ctaLabel,
        duration_seconds: Number(durationSeconds),
        is_active: true
      });
      setTitle('');
      setDescription('');
      setMediaUrl('');
      setThumbnailUrl('');
      setDestinationUrl('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao cadastrar anúncio.');
    }
  };

  const handleToggle = async (id: string) => {
    await adflowApi.toggleAd(id);
    await loadAll();
  };

  const handleDelete = async (id: string) => {
    await adflowApi.deleteAd(id);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Gerenciamento de Anúncios</h1>
        <p className="text-sm text-slate-500">Cadastre vídeos, banners e cards exibidos imediatamente no ADVIEW quando sua campanha estiver aprovada.</p>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3">
        <div className="md:col-span-3">
          <h2 className="text-base font-bold text-slate-900">Novo Anúncio Próprio</h2>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Campanha</label>
          <select
            required
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Selecione uma campanha...</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Título do Anúncio</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="Ex: Lançamento Produto X"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Formato</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'video' | 'banner' | 'featured_card')}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="video">Vídeo (Player Principal)</option>
            <option value="featured_card">Card em Destaque</option>
            <option value="banner">Banner</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">URL da Mídia (MP4 / Imagem)</label>
          <input
            type="url"
            required
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="https://cdn.seudominio.com/video.mp4"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">URL da Miniatura (opcional)</label>
          <input
            type="url"
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="https://cdn.seudominio.com/thumb.jpg"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">URL de Destino (Anunciante)</label>
          <input
            type="url"
            required
            value={destinationUrl}
            onChange={(e) => setDestinationUrl(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="https://anunciante.com"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Texto do Botão (CTA)</label>
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Duração (segundos)</label>
          <input
            type="number"
            min={0}
            value={durationSeconds}
            onChange={(e) => setDurationSeconds(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Descrição</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="Resumo exibido no ADVIEW"
          />
        </div>

        <div className="flex justify-end md:col-span-3">
          <button
            type="submit"
            disabled={!campaignId}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-600 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Cadastrar Anúncio
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Anúncio</th>
              <th className="px-4 py-3">Campanha</th>
              <th className="px-4 py-3">Formato</th>
              <th className="px-4 py-3">Métricas Válidas</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Carregando anúncios...
                </td>
              </tr>
            ) : ads.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhum anúncio cadastrado ainda.
                </td>
              </tr>
            ) : (
              ads.map((ad) => (
                <tr key={ad.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{ad.title}</p>
                    <p className="max-w-xs truncate text-xs text-slate-500">{ad.destination_url}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-slate-800">{ad.campaign_title}</p>
                    <p className="text-slate-500">{ad.advertiser_name}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {ad.format}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {ad.valid_impressions} imp • {ad.valid_clicks} cliques
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        ad.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ad.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="space-x-2 px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleToggle(ad.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-purple-400"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {ad.is_active ? 'Desativar' : 'Ativar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(ad.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
