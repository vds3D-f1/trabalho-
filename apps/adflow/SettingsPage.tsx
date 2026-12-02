import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Mail, Save } from 'lucide-react';
import { adflowApi } from '../lib/api';

export function SettingsPage() {
  const [siteName, setSiteName] = useState('ADVIEW');
  const [tagline, setTagline] = useState('');
  const [maxIpEvents, setMaxIpEvents] = useState(30);
  const [dedupeSeconds, setDedupeSeconds] = useState(20);
  const [contacts, setContacts] = useState<Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    created_at: string;
  }>>([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = async () => {
    const res = await adflowApi.getSettings();
    const branding = res.settings.find((s) => s.key === 'adview_branding')?.value_json;
    const ivt = res.settings.find((s) => s.key === 'ivt_protection')?.value_json;

    if (branding) {
      setSiteName(String(branding.siteName ?? 'ADVIEW'));
      setTagline(String(branding.tagline ?? ''));
    }
    if (ivt) {
      setMaxIpEvents(Number(ivt.maxEventsPerIpPerMinute ?? 30));
      setDedupeSeconds(Number(ivt.dedupeWindowSeconds ?? 20));
    }
    setContacts(res.contact_messages);
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const saveBranding = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    await adflowApi.updateSetting('adview_branding', {
      siteName,
      tagline,
      autoplayMutedSequential: true
    });
    setFeedback('Identidade do ADVIEW atualizada com sucesso.');
  };

  const saveIvt = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    await adflowApi.updateSetting('ivt_protection', {
      maxEventsPerIpPerMinute: Number(maxIpEvents),
      dedupeWindowSeconds: Number(dedupeSeconds),
      requireValidUserAgent: true
    });
    setFeedback('Limites de proteção IVT salvos.');
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      await adflowApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Sua senha administrativa foi alterada com segurança.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao trocar senha.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Configurações do Sistema</h1>
        <p className="text-sm text-slate-500">Parâmetros globais do ADVIEW, auditoria IVT, segurança da conta e mensagens de contato.</p>
      </div>

      {feedback && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={saveBranding} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Identidade Pública do ADVIEW</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Nome do Site Público</label>
            <input value={siteName} onChange={(e) => setSiteName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Subtítulo / Slogan</label>
            <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white">
            <Save className="h-3.5 w-3.5" /> Salvar Identidade
          </button>
        </form>

        <form onSubmit={saveIvt} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Proteção Anti-IVT</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Máximo de eventos por IP/minuto</label>
            <input type="number" min={5} value={maxIpEvents} onChange={(e) => setMaxIpEvents(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Janela de deduplicação (segundos)</label>
            <input type="number" min={5} value={dedupeSeconds} onChange={(e) => setDedupeSeconds(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white">
            <Save className="h-3.5 w-3.5" /> Salvar Regras IVT
          </button>
        </form>
      </div>

      <form onSubmit={handlePasswordChange} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3">
        <div className="flex items-center gap-2 md:col-span-3">
          <KeyRound className="h-4 w-4 text-purple-600" />
          <h2 className="text-base font-bold text-slate-900">Alterar Minha Senha Administrativa</h2>
        </div>
        <input
          type="password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Senha atual"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="password"
          required
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Nova senha (mín. 8 caracteres)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-purple-600">
          Atualizar Senha
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-indigo-700" />
          <h2 className="text-base font-bold text-slate-900">Mensagens Recebidas via Contato do ADVIEW</h2>
        </div>
        {contacts.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhuma mensagem recebida ainda.</p>
        ) : (
          <div className="space-y-3">
            {contacts.map((msg) => (
              <div key={msg.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{msg.subject} — {msg.name} ({msg.email})</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5">{msg.status}</span>
                </div>
                <p className="text-slate-700">{msg.message}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void adflowApi.updateContactStatus(msg.id, 'read').then(loadSettings)}
                    className="rounded border border-slate-300 px-2 py-0.5 font-semibold"
                  >
                    Marcar como Lida
                  </button>
                  <button
                    type="button"
                    onClick={() => void adflowApi.updateContactStatus(msg.id, 'archived').then(loadSettings)}
                    className="rounded border border-slate-300 px-2 py-0.5 font-semibold"
                  >
                    Arquivar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
