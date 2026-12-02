export function PrivacyPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-[#1e294b] bg-[#0b1022] p-8 animate-fade-up">
      <header className="border-b border-[#1e294b] pb-4">
        <h1 className="text-3xl font-extrabold text-white">Política de Privacidade</h1>
        <p className="mt-1 text-xs text-slate-400">Última atualização: {new Date().getFullYear()}</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">1. Dados Coletados</h2>
        <p>
          O ADVIEW coleta apenas informações técnicas mínimas necessárias para entregar campanhas publicitárias, medir
          impressões e cliques legítimos e prevenir tráfego inválido (IVT). Endereços IP são convertidos em hashes
          criptográficos irreversíveis (SHA-256) antes de serem armazenados.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">2. Formulário de Contato</h2>
        <p>
          Quando você envia uma mensagem pela página de Contato, coletamos nome, e-mail, assunto e conteúdo da
          mensagem exclusivamente para responder à sua solicitação comercial ou de suporte.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">3. Redes de Publicidade Parceiras (Monetag)</h2>
        <p>
          Espaços publicitários operados pela rede Monetag seguem as políticas de privacidade da própria rede parceira.
          Ao interagir com anúncios de terceiros, você poderá ser direcionado a sites externos regidos por políticas
          próprias.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-300">
        <h2 className="text-lg font-bold text-white">4. Seus Direitos (LGPD)</h2>
        <p>
          Você pode solicitar esclarecimentos, correção ou exclusão de dados pessoais enviados voluntariamente através
          da nossa página de Contato.
        </p>
      </section>
    </article>
  );
}
