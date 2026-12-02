import { CheckCircle2, ShieldCheck, Tv } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-fade-up">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300">
          <Tv className="h-3.5 w-3.5" /> Sobre a Plataforma
        </span>
        <h1 className="text-3xl font-extrabold text-white">O que é o ADVIEW?</h1>
        <p className="text-base leading-relaxed text-slate-300">
          O ADVIEW é uma vitrine pública de publicidade projetada para oferecer acesso direto, limpo e organizado a
          campanhas digitais aprovadas, apresentações em vídeo de marcas e espaços publicitários oficiais.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#1e294b] bg-[#0b1022] p-6 space-y-3">
          <ShieldCheck className="h-6 w-6 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">Transparência com o Visitante</h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Todo anúncio exibido identifica claramente o anunciante e direciona o visitante apenas quando há clique
            voluntário. Não utilizamos redirecionamentos ocultos nem atualização automática artificial de página.
          </p>
        </div>

        <div className="rounded-2xl border border-[#1e294b] bg-[#0b1022] p-6 space-y-3">
          <CheckCircle2 className="h-6 w-6 text-purple-400" />
          <h2 className="text-lg font-bold text-white">Qualidade e Auditoria</h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Nossa operação conta com monitoramento contínuo de disponibilidade, verificação técnica de links de destino
            e auditoria contra tráfego inválido (IVT) integrada ao centro operacional ADFLOW.
          </p>
        </div>
      </div>
    </div>
  );
}
