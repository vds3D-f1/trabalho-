import { useEffect, useState, type FormEvent } from 'react';
import { formatCurrencyBRLFromCents, type Campaign } from '@adflow/shared';
import { CheckCircle2, PauseCircle, Plus, Trash2 } from 'lucide-react';
import { adflowApi } from '../lib/api';

type CampaignRow = Campaign & { ads_count: number; valid_impressions: number; valid_clicks: number };

export function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [advertiserName, setAdvertiserName] = useState('');
  const [advertiserWebsite, setAdvertiserWebsite] = useState('');
  const [advertiserDescription, setAdvertiserDescription] = useState('');
  const [budgetReais, setBudgetReais] = useState('0');
  const [dailyLimitViews, setDailyLimitViews] = useState('');
  const [status, setStatus] = useState<Campaign['status']>('approved');

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await adflowApi.getCampaigns();
      setCampaigns(res.campaigns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao listar campanhas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCampaigns();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const budgetCents = Math.max(0, Math.round(Number(budgetReais.replace(',', '.')) * 100));
      await adflowApi.createCampaign({
        title,
        advertiser_name: advertiserName,
        advertiser_website: advertiserWebsite,
        advertiser_description: advertiserDescription,
        budget_cents: Number.isFinite(budgetCents) ? budgetCents : 0,
        daily_limit_views: dailyLimitViews ? Number(dailyLimitViews) : null,
        status
      });
      setTitle('');
      setAdvertiserName('');
      setAdvertiserWebsite('');
      setAdvertiserDescription('');
      await loadCampaigns();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar campanha.');
    }
  };

  const changeStatus = async (id: string, nextStatus: Campaign['status']) => {
    await adflowApi.updateCampaignStatus(id, nextStatus);
    await loadCampaigns();
  };

  const handleDelete = async (id: string) => {
    await adflowApi.deleteCampaign(id);
    await loadCampaigns();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Campanhas Publicitárias</h1>
        <p className="text-sm text-slate-500">Somente campanhas com status aprovado e anúncios ativos ficam visíveis no ADVIEW.</p>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3">
        <div className="md:col-span-3">
          <h2 className="text-base font-bold text-slate-900">Nova Campanha</h2>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Título da Campanha</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="Campanha Institucional 2026"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Nome do Anunciante</label>
          <input
            required
            value={advertiserName}
            onChange={(e) => setAdvertiserName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="Empresa Parceira Ltda"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Site Oficial do Anunciante</label>
          <input
            type="url"
            required
            value={advertiserWebsite}
            onChange={(e) => setAdvertiserWebsite(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="https://empresa.com.br"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Orçamento Contratado (BRL)</label>
          <input
            value={budgetReais}
            onChange={(e) => setBudgetReais(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Limite Diário de Impressões (opcional)</label>
          <input
            type="number"
            min={1}
            value={dailyLimitViews}
            onChange={(e) => setDailyLimitViews(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="Ilimitado"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Status Inicial</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Campaign['status'])}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="approved">Aprovada (Publicar no ADVIEW)</option>
            <option value="pending_review">Em Revisão</option>
            <option value="draft">Rascunho</option>
            <option value="paused">Pausada</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-semibold text-slate-600">Descrição do Anunciante</label>
          <input
            value={advertiserDescription}
            onChange={(e) => setAdvertiserDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder="Descrição transparente exibida aos visitantes do ADVIEW"
          />
        </div>

        <div className="flex justify-end md:col-span-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-600"
          >
            <Plus className="h-4 w-4" /> Criar Campanha
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Campanha / Anunciante</th>
              <th className="px-4 py-3">Orçamento</th>
              <th className="px-4 py-3">Anúncios</th>
              <th className="px-4 py-3">Entrega Real</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">Carregando campanhas...</td>
              </tr>
            ) : campaigns.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">Nenhuma campanha cadastrada.</td>
              </tr>
            ) : (
              campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{c.title}</p>
                    <p className="text-xs text-slate-500">{c.advertiser_name} • {c.advertiser_website}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    {formatCurrencyBRLFromCents(c.budget_cents)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{c.ads_count} criativos</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c.valid_impressions} imp • {c.valid_clicks} cliques
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : c.status === 'paused'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="space-x-1.5 px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void changeStatus(c.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => void changeStatus(c.id, 'paused')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                    >
                      <PauseCircle className="h-3.5 w-3.5" /> Pausar
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(c.id)}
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
