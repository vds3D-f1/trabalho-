import { useEffect, useState } from 'react';
import type { SystemLogRecord } from '@adflow/shared';
import { RefreshCw } from 'lucide-react';
import { adflowApi } from '../lib/api';

export function LogsPage() {
  const [logs, setLogs] = useState<SystemLogRecord[]>([]);
  const [level, setLevel] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await adflowApi.getLogs(level, search);
      setLogs(res.logs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLogs();
  }, [level]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Logs do Sistema</h1>
          <p className="text-sm text-slate-500">Auditoria persistente de operações, segurança, Backend e Worker.</p>
        </div>

        <button
          type="button"
          onClick={() => void loadLogs()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
        >
          <option value="all">Todos os Níveis</option>
          <option value="info">info</option>
          <option value="warn">warn</option>
          <option value="error">error</option>
          <option value="security">security</option>
        </select>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void loadLogs();
          }}
          placeholder="Buscar por origem ou mensagem..."
          className="min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <button type="button" onClick={() => void loadLogs()} className="rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white">
          Buscar
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Data/Hora</th>
              <th className="px-4 py-3">Nível</th>
              <th className="px-4 py-3">Origem</th>
              <th className="px-4 py-3">Mensagem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">Nenhum log registrado para o filtro.</td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                    {new Date(log.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        log.level === 'error' || log.level === 'security'
                          ? 'bg-rose-50 text-rose-700'
                          : log.level === 'warn'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {log.level}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-700">{log.source}</td>
                  <td className="px-4 py-2.5 text-slate-800">{log.message}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
