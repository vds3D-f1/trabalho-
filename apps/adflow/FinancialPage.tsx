import { useEffect, useState, type FormEvent } from 'react';
import { formatCurrencyBRLFromCents, type Campaign, type TransactionRecord } from '@adflow/shared';
import { CheckCircle2, Clock, CreditCard, DollarSign, Plus, Wallet } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { adflowApi, type FinancialSummaryResponse } from '../lib/api';

export function FinancialPage() {
  const [data, setData] = useState<FinancialSummaryResponse | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [source, setSource] = useState<TransactionRecord['source']>('own_campaign');
  const [status, setStatus] = useState<TransactionRecord['status']>('pending');
  const [campaignId, setCampaignId] = useState('');
  const [amountValue, setAmountValue] = useState('0.00');
  const [currency, setCurrency] = useState('BRL');
  const [referenceCode, setReferenceCode] = useState('');
  const [description, setDescription] = useState('');

  const loadFinancial = async () => {
    try {
      const [finRes, campRes] = await Promise.all([
        adflowApi.getFinancialSummary(fromDate, toDate),
        adflowApi.getCampaigns()
      ]);
      setData(finRes);
      setCampaigns(campRes.campaigns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar financeiro.');
    }
  };

  useEffect(() => {
    void loadFinancial();
  }, []);

  const handleCreateTransaction = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountCents = Math.round(Number(amountValue.replace(',', '.')) * 100);
    if (!Number.isFinite(amountCents)) {
      setError('Valor numérico inválido.');
      return;
    }

    try {
      await adflowApi.createTransaction({
        source,
        status,
        campaign_id: campaignId || null,
        amount_cents: amountCents,
        currency,
        reference_code: referenceCode || null,
        description
      });
      setDescription('');
      setReferenceCode('');
      setAmountValue('0.00');
      await loadFinancial();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar transação.');
    }
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Painel Financeiro</h1>
          <p className="text-sm text-slate-500">
            Separação rigorosa entre repasses Monetag confirmados/informados e receita de campanhas próprias. Nenhum valor é estimado como pago.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={() => void loadFinancial()}
            className="rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white"
          >
            Filtrar Período
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Monetag Informada (Painel)"
          value={formatCurrencyBRLFromCents(
            summary?.monetag_reported_panel_cents ?? 0,
            summary?.monetag_reported_currency ?? 'USD'
          )}
          subtitle="Somatório registrado manualmente do painel Monetag"
          icon={<DollarSign className="h-5 w-5" />}
          tone="purple"
        />
        <StatCard
          title="Monetag Confirmada (Recebida)"
          value={formatCurrencyBRLFromCents(summary?.monetag_confirmed_cents ?? 0)}
          subtitle={`Pendente: ${formatCurrencyBRLFromCents(summary?.monetag_pending_cents ?? 0)}`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          title="Campanhas Próprias (Confirmado)"
          value={formatCurrencyBRLFromCents(summary?.own_confirmed_cents ?? 0)}
          subtitle={`Pendente: ${formatCurrencyBRLFromCents(summary?.own_pending_cents ?? 0)}`}
          icon={<Wallet className="h-5 w-5" />}
          tone="default"
        />
        <StatCard
          title="Saques / Repasses Confirmados"
          value={formatCurrencyBRLFromCents(summary?.payouts_confirmed_cents ?? 0)}
          subtitle="Movimentações confirmadas de saída"
          icon={<Clock className="h-5 w-5" />}
          tone="warning"
        />
      </div>

      {/* Provedores de pagamento preparados */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-indigo-700" />
          <h2 className="text-sm font-bold text-slate-900">Provedores de Pagamento Autorizados (Configurável em Configurações)</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {Object.entries(data?.payment_providers ?? {}).map(([key, info]) => (
            <div key={key} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <span className="font-semibold text-slate-800">{info.label}</span>
              <span className={`rounded-full px-2 py-0.5 font-bold ${info.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                {info.enabled ? 'Habilitado' : 'Aguardando'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Formulário de registro de transação real */}
      <form onSubmit={handleCreateTransaction} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3">
        <div className="md:col-span-3">
          <h2 className="text-base font-bold text-slate-900">Registrar Transação Real</h2>
        </div>

        <select value={source} onChange={(e) => setSource(e.target.value as TransactionRecord['source'])} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          <option value="own_campaign">Receita de Campanha Própria</option>
          <option value="monetag">Repasse Oficial Monetag</option>
          <option value="payout">Saque / Transferência</option>
          <option value="adjustment">Ajuste Contábil</option>
        </select>

        <select value={status} onChange={(e) => setStatus(e.target.value as TransactionRecord['status'])} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          <option value="pending">Pendente (Aguardando confirmação)</option>
          <option value="confirmed">Confirmada (Recebida)</option>
        </select>

        <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          <option value="">Sem campanha vinculada</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>

        <input
          required
          value={amountValue}
          onChange={(e) => setAmountValue(e.target.value)}
          placeholder="Valor (ex: 150.00)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />

        <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          <option value="BRL">BRL</option>
          <option value="USD">USD</option>
        </select>

        <input
          value={referenceCode}
          onChange={(e) => setReferenceCode(e.target.value)}
          placeholder="Comprovante / Referência (opcional)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />

        <input
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrição detalhada da transação"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm md:col-span-2"
        />

        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-purple-600">
          <Plus className="h-4 w-4" /> Lançar Transação
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Origem</th>
              <th className="px-4 py-3">Descrição</th>
              <th className="px-4 py-3">Valor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!data || data.transactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhuma transação registrada até o momento.
                </td>
              </tr>
            ) : (
              data.transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500">{new Date(tx.created_at).toLocaleDateString('pt-BR')}</td>
                  <td className="px-4 py-3 font-semibold">{tx.source}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{tx.description}</p>
                    {tx.reference_code && <p className="text-[11px] text-slate-500">Ref: {tx.reference_code}</p>}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatCurrencyBRLFromCents(tx.amount_cents, tx.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        tx.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : tx.status === 'pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
                  <td className="space-x-1.5 px-4 py-3 text-right">
                    {tx.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void adflowApi.updateTransactionStatus(tx.id, 'confirmed').then(loadFinancial)}
                          className="rounded-lg border border-emerald-300 px-2.5 py-1 font-semibold text-emerald-700"
                        >
                          Confirmar Recebimento
                        </button>
                        <button
                          type="button"
                          onClick={() => void adflowApi.updateTransactionStatus(tx.id, 'cancelled').then(loadFinancial)}
                          className="rounded-lg border border-rose-300 px-2.5 py-1 font-semibold text-rose-700"
                        >
                          Cancelar
                        </button>
                      </>
                    )}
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
