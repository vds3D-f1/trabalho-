import { useEffect, useState } from 'react';
import { AGENT_ROLE_DISTRIBUTION, type AgentRecord, type AgentTaskRecord } from '@adflow/shared';
import { Bot, History, Pause, Play, RefreshCw, Zap } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { adflowApi } from '../lib/api';

export function AgentsPage() {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [summary, setSummary] = useState({ total: 0, running: 0, waiting: 0, paused: 0, error: 0 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedAgent, setSelectedAgent] = useState<AgentRecord | null>(null);
  const [historyTasks, setHistoryTasks] = useState<AgentTaskRecord[]>([]);

  const loadAgents = async () => {
    setLoading(true);
    try {
      const res = await adflowApi.getAgents({
        status: statusFilter,
        role: roleFilter,
        search
      });
      setAgents(res.agents);
      setSummary(res.summary);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAgents();
  }, [statusFilter, roleFilter]);

  const openHistory = async (agent: AgentRecord) => {
    const res = await adflowApi.getAgentHistory(agent.id);
    setSelectedAgent(res.agent);
    setHistoryTasks(res.tasks);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Painel dos 100 Agentes Operacionais</h1>
          <p className="text-sm text-slate-500">
            Execução real em segundo plano pelo Worker independente (sem gerar tráfego ou cliques artificiais).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void adflowApi.bulkAgents('pause_all').then(loadAgents)}
            className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            Pausar Todos
          </button>
          <button
            type="button"
            onClick={() => void adflowApi.bulkAgents('resume_all').then(loadAgents)}
            className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            Reativar Todos
          </button>
          <button
            type="button"
            onClick={() => void loadAgents()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard title="Total" value={summary.total} icon={<Bot className="h-5 w-5" />} tone="purple" />
        <StatCard title="Executando" value={summary.running} icon={<Zap className="h-5 w-5" />} tone="success" />
        <StatCard title="Aguardando" value={summary.waiting} icon={<Play className="h-5 w-5" />} tone="default" />
        <StatCard title="Pausados" value={summary.paused} icon={<Pause className="h-5 w-5" />} tone="warning" />
        <StatCard title="Com Erro" value={summary.error} icon={<Bot className="h-5 w-5" />} tone="danger" />
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
        >
          <option value="all">Todos os Status</option>
          <option value="running">Executando</option>
          <option value="waiting">Aguardando</option>
          <option value="paused">Pausados</option>
          <option value="error">Com Erro</option>
        </select>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
        >
          <option value="all">Todas as 9 Funções</option>
          {AGENT_ROLE_DISTRIBUTION.map((r) => (
            <option key={r.role} value={r.role}>
              {r.role} ({r.count})
            </option>
          ))}
        </select>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void loadAgents();
          }}
          placeholder="Buscar por código (AG-001) ou nome..."
          className="min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <button
          type="button"
          onClick={() => void loadAgents()}
          className="rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white"
        >
          Filtrar
        </button>
      </div>

      {selectedAgent && (
        <div className="rounded-2xl border border-purple-200 bg-white p-6 shadow-md">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Histórico — {selectedAgent.code} ({selectedAgent.name})
              </h2>
              <p className="text-xs text-slate-500">Função: {selectedAgent.role} • Execuções totais: {selectedAgent.total_tasks_executed}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAgent(null)}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600"
            >
              Fechar
            </button>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {historyTasks.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma execução registrada para este agente ainda.</p>
            ) : (
              historyTasks.map((t) => (
                <div key={t.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{t.task_name} ({t.trigger_type})</span>
                    <span className={t.status === 'failed' ? 'text-rose-600' : 'text-emerald-700'}>
                      {t.status} • {t.duration_ms ?? 0}ms
                    </span>
                  </div>
                  {t.error_message && <p className="mt-1 text-rose-600">{t.error_message}</p>}
                  {t.result_payload && (
                    <pre className="mt-1 overflow-x-auto text-[11px] text-slate-600">
                      {JSON.stringify(t.result_payload)}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Agente</th>
              <th className="px-4 py-3">Função</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Último Resultado</th>
              <th className="px-4 py-3">Execuções / Erros</th>
              <th className="px-4 py-3 text-right">Controles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {agents.map((ag) => (
              <tr key={ag.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-bold text-slate-900">{ag.code} — {ag.name}</p>
                  <p className="text-[11px] text-slate-500">{ag.current_task}</p>
                </td>
                <td className="px-4 py-3 font-semibold text-indigo-700">{ag.role}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      ag.status === 'running'
                        ? 'bg-purple-100 text-purple-800'
                        : ag.status === 'waiting'
                        ? 'bg-emerald-50 text-emerald-700'
                        : ag.status === 'paused'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {ag.status}
                  </span>
                </td>
                <td className="max-w-xs px-4 py-3">
                  <p className="truncate text-slate-700">{ag.last_result_summary || 'Aguardando primeira execução'}</p>
                  <p className="text-[10px] text-slate-400">
                    Última: {ag.last_run_at ? new Date(ag.last_run_at).toLocaleString('pt-BR') : '—'}
                  </p>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {ag.total_tasks_executed} ok / <span className="text-rose-600">{ag.error_count} err</span>
                </td>
                <td className="space-x-1.5 whitespace-nowrap px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => void adflowApi.runAgentManual(ag.id).then(loadAgents)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1 font-semibold text-white hover:bg-purple-600"
                    title="Executar tarefa manualmente"
                  >
                    <Zap className="h-3 w-3" /> Executar
                  </button>
                  {ag.status === 'paused' ? (
                    <button
                      type="button"
                      onClick={() => void adflowApi.resumeAgent(ag.id).then(loadAgents)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 px-2.5 py-1 font-semibold text-emerald-700"
                    >
                      <Play className="h-3 w-3" /> Reativar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void adflowApi.pauseAgent(ag.id).then(loadAgents)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-2.5 py-1 font-semibold text-amber-700"
                    >
                      <Pause className="h-3 w-3" /> Pausar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void openHistory(ag)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700"
                  >
                    <History className="h-3 w-3" /> Histórico
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
