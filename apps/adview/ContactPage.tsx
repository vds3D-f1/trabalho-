import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { submitContactMessage } from '../lib/api';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    setSuccessId(null);

    try {
      const res = await submitContactMessage({ name, email, subject, message });
      setSuccessId(res.id);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar mensagem.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-up">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
          <Mail className="h-3.5 w-3.5" /> Fale Conosco
        </div>
        <h1 className="text-3xl font-extrabold text-white">Contato Comercial e Suporte</h1>
        <p className="text-sm text-slate-400">
          Deseja anunciar no ADVIEW ou enviar uma solicitação? Preencha o formulário abaixo.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#1e294b] bg-[#0b1022] p-6 shadow-xl"
      >
        {successId && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold">Mensagem enviada com sucesso!</p>
              <p className="text-xs text-emerald-300/80">Protocolo registrado: {successId}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">Seu Nome</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#25335c] bg-[#070b18] px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-500"
              placeholder="Nome completo ou empresa"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#25335c] bg-[#070b18] px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-500"
              placeholder="voce@empresa.com"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">Assunto</label>
          <input
            type="text"
            required
            minLength={3}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-[#25335c] bg-[#070b18] px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-500"
            placeholder="Ex: Anunciar campanha em vídeo"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">Mensagem</label>
          <textarea
            required
            minLength={10}
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-[#25335c] bg-[#070b18] px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-500"
            placeholder="Descreva sua solicitação..."
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3 text-sm font-bold text-white transition hover:from-indigo-500 hover:to-purple-500 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {sending ? 'Enviando...' : 'Enviar Mensagem'}
        </button>
      </form>
    </div>
  );
}
