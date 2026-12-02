import { useEffect, useState } from 'react';
import type { AlertRecord } from '@adflow/shared';
import { Bell, CheckCircle2, Eye } from 'lucide-react';
import { adflowApi } from '../lib/api';

export function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [filter, setFilter] = useState('all');

  const loadAlerts = async (status = filter) => {
    const res = await adflowApi.getAlerts(status);
    setAlerts(res.alerts);
  };

  useEffect(() => {
    void loadAlerts(filter);
  }, [filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Alertas Operacionais</h1>
          <p className="text-sm text-slate-500">Ocorrências reais detectadas pelos agentes de monitoramento, auditoria e IVT.</p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="all">Todos os Alertas</option>
          <option value="open">Abertos</option>
          <option value="acknowledged">Reconhecidos</option>
          <option value="resolved">Resolvidos</option>
        </select>
      </div>

      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Nenhum alerta encontrado para este filtro.
          </div>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bell className={`h-4 w-4 ${alert.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'}`} />
                  <h2 className="font-bold text-slate-900">{alert.title}</h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {alert.severity}
                  </span>
                  <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
                    {alert.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{alert.message}</p>
                <p className="text-[11px] text-slate-400">
                  Origem: {alert.source} • {new Date(alert.created_at).toLocaleString('pt-BR')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {alert.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => void adflowApi.updateAlertStatus(alert.id, 'acknowledged').then(() => loadAlerts(filter))}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800"
                  >
                    <Eye className="h-3.5 w-3.5" /> Reconhecer
                  </button>
                )}
                {alert.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => void adflowApi.updateAlertStatus(alert.id, 'resolved').then(() => loadAlerts(filter))}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolver
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
