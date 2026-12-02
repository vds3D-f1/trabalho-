import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, Bot, CheckCircle2, Database, Globe, Layers, Megaphone, RefreshCw, Server } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { adflowApi, type OverviewResponse, type ReportsSummaryResponse } from '../lib/api';

export function OverviewPage() {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [reports, setReports] = useState<ReportsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, rep] = await Promise.all([adflowApi.getOverview(), adflowApi.getReportsSummary(7)]);
      setOverview(ov);
      setReports(rep);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar visão geral.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  if (loading && !overview) {
    return <div className="py-12 text-center text-sm text-slate-500">Carregando indicadores reais do sistema...</div>;
  }

  if (error || !overview) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error || 'Falha ao carregar visão geral.'}
      </div>
    );
  }

  const dailyRows = reports?.internal_daily ?? [];
  const maxImpressions = Math.max(...dailyRows.map((d) => d.valid_impressions), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Visão Geral do Ecossistema</h1>
          <p className="text-sm text-slate-500">Estado real em tempo de consulta de todos os serviços e métricas registradas.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-purple-400"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar Agora
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Site ADVIEW"
          value={overview.services.adview.online ? 'Online' : 'Offline'}
          subtitle={`HTTP ${overview.services.adview.statusCode ?? '—'} • ${overview.services.adview.latencyMs}ms`}
          icon={<Globe className="h-5 w-5" />}
          tone={overview.services.adview.online ? 'success' : 'danger'}
        />
        <StatCard
          title="Backend API"
          value={overview.services.backend.online ? 'Online' : 'Offline'}
          subtitle={`Uptime: ${overview.services.backend.uptimeSeconds}s`}
          icon={<Server className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          title="PostgreSQL"
          value={overview.services.database.ok ? 'Conectado' : 'Falha'}
          subtitle={`Latência: ${overview.services.database.latencyMs}ms`}
          icon={<Database className="h-5 w-5" />}
          tone={overview.services.database.ok ? 'success' : 'danger'}
        />
        <StatCard
          title="Worker (100 Agentes)"
          value={overview.services.worker.online ? 'Ativo' : 'Offline'}
          subtitle={
            overview.services.worker.heartbeat
              ? `${overview.services.worker.heartbeat.tasks_last_minute} tarefas/min`
              : 'Sem heartbeat recente'
          }
          icon={<Activity className="h-5 w-5" />}
          tone={overview.services.worker.online ? 'purple' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Agentes Ativos / Aguardando"
          value={`${overview.agents.running + overview.agents.waiting}/${overview.agents.total}`}
          subtitle={`Executando: ${overview.agents.running} • Pausados: ${overview.agents.paused} • Erros: ${overview.agents.error}`}
          icon={<Bot className="h-5 w-5" />}
          tone="purple"
        />
        <StatCard
          title="Campanhas Aprovadas"
          value={overview.campaigns.approved}
          subtitle={`Total cadastradas: ${overview.campaigns.total}`}
          icon={<Megaphone className="h-5 w-5" />}
          tone="default"
        />
        <StatCard
          title="Espaços Publicitários"
          value={`${overview.spaces.active}/${overview.spaces.configured}`}
          subtitle="Espaços ativos sobre configurados"
          icon={<Layers className="h-5 w-5" />}
          tone="default"
        />
        <StatCard
          title="Telemetria Válida (7d)"
          value={overview.telemetry_7d.valid_impressions}
          subtitle={`Cliques: ${overview.telemetry_7d.valid_clicks} • IVT bloqueado: ${overview.telemetry_7d.ivt_blocked}`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Impressões e Cliques Reais (Últimos 7 dias)</h2>
            <p className="text-xs text-slate-500">Somente eventos legítimos registrados no PostgreSQL pelo ADVIEW.</p>
          </div>

          {dailyRows.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              Nenhum evento registrado nos últimos 7 dias. Nenhum dado fictício foi gerado.
            </div>
          ) : (
            <div className="flex h-52 items-end gap-3 pt-4">
              {dailyRows.map((row) => {
                const heightPct = Math.max(Math.round((row.valid_impressions / maxImpressions) * 100), 4);
                return (
                  <div key={row.day} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-700">{row.valid_impressions}</span>
                    <div className="flex h-36 w-full items-end justify-center rounded-lg bg-slate-100 p-1">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[36px] rounded-md bg-gradient-to-t from-indigo-700 to-purple-500 transition-all"
                        title={`${row.day}: ${row.valid_impressions} impressões, ${row.valid_clicks} cliques`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500">{row.day.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Últimos Erros e Segurança</h2>
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              {overview.open_alerts} alertas abertos
            </span>
          </div>

          {overview.recent_errors.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              Nenhum erro recente registrado no sistema.
            </div>
          ) : (
            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {overview.recent_errors.map((err) => (
                <div key={err.id} className="rounded-xl border border-rose-100 bg-rose-50/50 p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold text-rose-800">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" /> {err.source}
                    </span>
                    <span className="text-[10px] text-rose-500">{new Date(err.created_at).toLocaleString('pt-BR')}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{err.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
