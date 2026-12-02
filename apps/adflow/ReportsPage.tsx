import { useEffect, useState } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import { adflowApi, type ReportsSummaryResponse } from '../lib/api';

export function ReportsPage() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<ReportsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReports = async (selectedDays = days) => {
    setLoading(true);
    try {
      const res = await adflowApi.getReportsSummary(selectedDays);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReports(days);
  }, [days]);

  const maxImp = Math.max(...(data?.internal_daily.map((r) => r.valid_impressions) ?? [0]), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Relatórios Analíticos</h1>
          <p className="text-sm text-slate-500">
            Separação transparente entre estatísticas internas válidas (ADVIEW) e resultados oficiais Monetag.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={14}>Últimos 14 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
          </select>
          <button
            type="button"
            onClick={() => void loadReports(days)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Atualizar
          </button>
        </div>
      </div>

      {/* Gráfico real de telemetria interna */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-purple-600" />
          <h2 className="text-base font-bold text-slate-900">Telemetria Interna Válida do ADVIEW ({days} dias)</h2>
        </div>

        {!data || data.internal_daily.length === 0 ? (
          <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
            Nenhum evento registrado neste período. Nenhum dado fictício é exibido.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex h-48 items-end gap-2 overflow-x-auto pt-4">
              {data.internal_daily.map((row) => {
                const heightPct = Math.max(Math.round((row.valid_impressions / maxImp) * 100), 5);
                return (
                  <div key={row.day} className="flex min-w-[36px] flex-1 flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold text-slate-700">{row.valid_impressions}</span>
                    <div className="flex h-32 w-full items-end justify-center rounded-lg bg-slate-100 p-1">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[30px] rounded-md bg-gradient-to-t from-indigo-700 to-purple-500"
                        title={`${row.day}: ${row.valid_impressions} impressões, ${row.valid_clicks} cliques, ${row.ivt_blocked} IVT bloqueados`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500">{row.day.slice(5)}</span>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Data</th>
                    <th className="py-2">Impressões Válidas</th>
                    <th className="py-2">Vídeos Iniciados</th>
                    <th className="py-2">Vídeos Concluídos</th>
                    <th className="py-2">Cliques Válidos</th>
                    <th className="py-2">IVT Bloqueado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.internal_daily.map((row) => (
                    <tr key={row.day}>
                      <td className="py-2 font-semibold">{row.day}</td>
                      <td className="py-2">{row.valid_impressions}</td>
                      <td className="py-2">{row.video_starts}</td>
                      <td className="py-2">{row.video_completes}</td>
                      <td className="py-2">{row.valid_clicks}</td>
                      <td className="py-2 text-amber-700">{row.ivt_blocked}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Desempenho por campanha própria */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-slate-900">Desempenho por Campanha Própria</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Campanha</th>
                <th className="py-2">Impressões</th>
                <th className="py-2">Cliques</th>
                <th className="py-2">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!data || data.campaign_breakdown.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">Sem campanhas no período.</td>
                </tr>
              ) : (
                data.campaign_breakdown.map((c) => {
                  const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : '0.00';
                  return (
                    <tr key={c.id}>
                      <td className="py-2">
                        <p className="font-bold text-slate-900">{c.title}</p>
                        <p className="text-[11px] text-slate-500">{c.advertiser_name}</p>
                      </td>
                      <td className="py-2">{c.impressions}</td>
                      <td className="py-2">{c.clicks}</td>
                      <td className="py-2 font-semibold text-indigo-700">{ctr}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Resultados oficiais Monetag separados */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-bold text-slate-900">Resultados Oficiais Monetag (Separado)</h2>
          <p className="mb-3 text-xs text-slate-500">
            Valores informados no painel oficial da Monetag e registrados na aba Integração Monetag.
          </p>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Data</th>
                <th className="py-2">Impressões</th>
                <th className="py-2">Cliques</th>
                <th className="py-2">Receita Oficial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!data || data.monetag_official_daily.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    Nenhum resultado oficial Monetag cadastrado no período.
                  </td>
                </tr>
              ) : (
                data.monetag_official_daily.map((m) => (
                  <tr key={m.day}>
                    <td className="py-2 font-semibold">{m.day}</td>
                    <td className="py-2">{m.impressions}</td>
                    <td className="py-2">{m.clicks}</td>
                    <td className="py-2 font-bold text-emerald-700">
                      {m.currency} {(m.revenue_cents / 100).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
