export function TermsPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-[#1e294b] bg-[#0b1022] p-8 animate-fade-up">
      <header className="border-b border-[#1e294b] pb-4">
        <h1 className="text-3xl font-extrabold text-white">Termos de Uso</h1>
        <p className="mt-1 text-xs text-slate-400">Regras de acesso e utilização do ADVIEW</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">1. Aceitação</h2>
        <p>
          Ao acessar o ADVIEW, você concorda com estes Termos de Uso. A plataforma exibe anúncios próprios revisados e
          espaços de redes publicitárias parceiras devidamente configuradas.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">2. Responsabilidade sobre Ofertas Externas</h2>
        <p>
          Produtos, serviços e conteúdos acessados por meio dos botões "Visitar Anunciante" ou links patrocinados são
          de responsabilidade exclusiva dos respectivos anunciantes e sites de destino.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">3. Uso Proibido</h2>
        <p>
          É expressamente proibido utilizar robôs, scripts automatizados ou qualquer mecanismo de tráfego artificial
          para simular visualizações ou cliques na plataforma.
        </p>
      </section>
    </article>
  );
}
