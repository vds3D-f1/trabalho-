# Ecossistema ADVIEW + ADFLOW

Monorepo completo composto por dois sites independentes conectados ao mesmo Backend REST (Node.js + TypeScript) e ao mesmo banco de dados PostgreSQL, acompanhados por um Worker independente em nuvem executando 100 agentes operacionais reais.

## Componentes

- **ADVIEW (`apps/adview`)**: Site público de publicidade (fundo escuro azul/preto/roxo), com player sequencial de vídeo para campanhas próprias, exibição imediata de anúncios aprovados, páginas institucionais (Sobre, Privacidade, Cookies, Termos e Contato) e integração técnica preparada para Monetag.
- **ADFLOW (`apps/adflow`)**: Central administrativa SaaS (menu lateral azul-escuro, branco e roxo) com 12 páginas reais para gerenciar anúncios, campanhas, integração Monetag, os 100 agentes operacionais, monitoramento/SLA, relatórios, financeiro, alertas, configurações, administradores e logs.
- **Backend (`services/backend`)**: API REST Express + TypeScript, autenticação JWT com sessões persistentes, `bcryptjs`, auditoria anti-IVT, verificação técnica Monetag e migrações PostgreSQL.
- **Worker (`services/worker`)**: Processo independente com fila no PostgreSQL, controle de concorrência, limite por minuto, heartbeat e recuperação automática de tarefas interrompidas para os 100 agentes distribuídos em 9 funções.
- **Shared (`packages/shared`)**: Tipos TypeScript, constantes e definições dos 100 agentes compartilhados entre todos os serviços.

## Início Rápido

Consulte os guias completos na pasta `documentation/`:

- `documentation/GUIA_DE_INSTALACAO.md`
- `documentation/ARQUIVOS_DO_PROJETO.md`
- `documentation/COMO_EDITAR_E_ATUALIZAR.md`
