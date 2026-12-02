import { useEffect, useState, type FormEvent } from 'react';
import type { AdminRole, AdminUser } from '@adflow/shared';
import { Plus, Power, Users } from 'lucide-react';
import { adflowApi } from '../lib/api';

export function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [advertisers, setAdvertisers] = useState<Array<{ id: string; name: string; email: string; company_name: string | null; status: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('operator');

  const [advName, setAdvName] = useState('');
  const [advEmail, setAdvEmail] = useState('');
  const [advCompany, setAdvCompany] = useState('');

  const loadData = async () => {
    setError(null);
    try {
      const res = await adflowApi.getAdmins();
      setAdmins(res.admins);
      setAdvertisers(res.advertisers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sem permissão ou erro ao carregar usuários.');
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adflowApi.createAdmin({ name, email, password, role });
      setName('');
      setEmail('');
      setPassword('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar administrador.');
    }
  };

  const handleCreateAdvertiser = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adflowApi.createAdvertiser({ name: advName, email: advEmail, company_name: advCompany });
      setAdvName('');
      setAdvEmail('');
      setAdvCompany('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar anunciante.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Usuários Administrativos e Anunciantes</h1>
        <p className="text-sm text-slate-500">Controle de acesso ao ADFLOW e base de parceiros anunciantes.</p>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-5">
        <div className="flex items-center gap-2 md:col-span-5">
          <Users className="h-4 w-4 text-purple-600" />
          <h2 className="text-base font-bold text-slate-900">Novo Administrador (Somente Super Admin)</h2>
        </div>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha inicial" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          <option value="operator">operator</option>
          <option value="admin">admin</option>
          <option value="viewer">viewer</option>
          <option value="super_admin">super_admin</option>
        </select>
        <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-bold text-white">
          <Plus className="h-4 w-4" /> Criar
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Papel</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-bold text-slate-900">{a.name}</td>
                <td className="px-4 py-3">{a.email}</td>
                <td className="px-4 py-3 font-semibold text-indigo-700">{a.role}</td>
                <td className="px-4 py-3">{a.is_active ? 'Ativo' : 'Desativado'}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => void adflowApi.toggleAdmin(a.id).then(loadData)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold"
                  >
                    <Power className="h-3 w-3" /> Alternar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={handleCreateAdvertiser} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-4">
        <h2 className="text-base font-bold text-slate-900 md:col-span-4">Cadastrar Anunciante</h2>
        <input required value={advName} onChange={(e) => setAdvName(e.target.value)} placeholder="Responsável" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input type="email" required value={advEmail} onChange={(e) => setAdvEmail(e.target.value)} placeholder="E-mail" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input value={advCompany} onChange={(e) => setAdvCompany(e.target.value)} placeholder="Empresa" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">Adicionar Anunciante</button>
      </form>

      {advertisers.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-xs">
          <h3 className="mb-2 font-bold text-slate-900">Anunciantes Cadastrados ({advertisers.length})</h3>
          <div className="space-y-1">
            {advertisers.map((u) => (
              <div key={u.id} className="flex justify-between border-b border-slate-100 py-1.5">
                <span><strong>{u.name}</strong> ({u.company_name || 'Sem empresa'}) — {u.email}</span>
                <span className="text-emerald-700 font-semibold">{u.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
