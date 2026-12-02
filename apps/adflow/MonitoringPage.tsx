import { useEffect, useState } from 'react';
import type { AgentTaskRecord } from '@adflow/shared';
import { Activity, RefreshCw } from 'lucide-react';
import { adflowApi } from '../lib/api';

type TaskRow = AgentTaskRecord & { agent_code: string; agent_name: string; agent_role: string };

export function MonitoringPage() {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [slaRows, setSlaRows] = useState<Array<{ role: string; total_runs: string; failed_runs: string; avg_duration_ms: string | null }>>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adflowApi.getWorkerTasks();
      setTasks(res.tasks);
      setSlaRows(res.sla_by_role);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Monitoramento e SLA do Worker</h1>
          <p className="text-sm text-slate-500">Latência média, taxa de falhas nas últimas 24 horas e fila de execuções recentes.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {slaRows.map((row) => (
          <div key={row.role} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">{row.role}</span>
              <Activity className="h-4 w-4 text-purple-600" />
            </div>
            <div className="mt-3 flex justify-between text-xs text-slate-600">
              <span>Execuções 24h: <strong>{row.total_runs}</strong></span>
              <span>Falhas: <strong className="text-rose-600">{row.failed_runs}</strong></span>
              <span>Média: <strong>{row.avg_duration_ms ?? 0}ms</strong></span>
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Agente</th>
              <th className="px-4 py-3">Tarefa</th>
              <th className="px-4 py-3">Gatilho</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Duração</th>
              <th className="px-4 py-3">Criada em</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhuma tarefa executada pelo Worker ainda.
                </td>
              </tr>
            ) : (
              tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {t.agent_code} ({t.agent_role})
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{t.task_name}</td>
                  <td className="px-4 py-2.5 text-slate-500">{t.trigger_type}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        t.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : t.status === 'failed'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{t.duration_ms ?? 0}ms</td>
                  <td className="px-4 py-2.5 text-slate-500">{new Date(t.created_at).toLocaleString('pt-BR')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
