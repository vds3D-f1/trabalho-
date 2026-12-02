export function CookiesPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-[#1e294b] bg-[#0b1022] p-8 animate-fade-up">
      <header className="border-b border-[#1e294b] pb-4">
        <h1 className="text-3xl font-extrabold text-white">Política de Cookies</h1>
        <p className="mt-1 text-xs text-slate-400">Transparência sobre armazenamento local e tecnologias similares</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">1. O que utilizamos</h2>
        <p>
          O ADVIEW utiliza armazenamento local do navegador (<code>localStorage</code>) para manter um identificador de
          sessão anônimo destinado exclusivamente a evitar contagem duplicada de visualizações e proteger anunciantes
          contra fraudes.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">2. Cookies de Parceiros de Publicidade</h2>
        <p>
          Quando espaços oficiais da rede Monetag estiverem habilitados, scripts da rede parceira podem utilizar
          cookies ou identificadores próprios para controle de frequência e entrega contextual de anúncios.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">3. Como gerenciar ou desativar</h2>
        <p>
          Você pode limpar ou bloquear cookies e dados de armazenamento local a qualquer momento nas configurações de
          privacidade do seu navegador.
        </p>
      </section>
    </article>
  );
}
