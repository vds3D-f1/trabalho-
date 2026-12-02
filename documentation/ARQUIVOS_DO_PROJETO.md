# Inventário Completo de Arquivos do Projeto (`adflow-adview`)

Total conferido: **109 arquivos** organizados em monorepo.
Estado de todos os arquivos listados: **Código completo gerado nas Etapas 1 a 6, pronto para gravação no repositório.**

## 1. Raiz do Monorepo (7 arquivos)

- `package.json` (`package.json`) — Workspaces npm e scripts centrais de dev, build, migração, seed e testes. Depende de: todos os workspaces.
- `tsconfig.base.json` (`tsconfig.base.json`) — Configuração base TypeScript estrita. Depende de: todos os `tsconfig.json`.
- `.gitignore` (`.gitignore`) — Bloqueia envio de `.env`, `node_modules` e `dist/` ao GitHub.
- `.env.example` (`.env.example`) — Modelo seguro de variáveis de ambiente sem segredos reais.
- `docker-compose.yml` (`docker-compose.yml`) — Orquestração Docker para PostgreSQL, Backend, Worker, ADVIEW e ADFLOW.
- `render.yaml` (`render.yaml`) — Blueprint para implantação em nuvem no Render.
- `README.md` (`README.md`) — Documentação inicial do repositório GitHub.

## 2. Pacote Compartilhado — `packages/shared` (6 arquivos)

- `package.json` (`packages/shared/package.json`) — Manifesto de `@adflow/shared`.
- `tsconfig.json` (`packages/shared/tsconfig.json`) — Build ESM + declarações `.d.ts`.
- `types.ts` (`packages/shared/src/types.ts`) — Tipos compartilhados (campanhas, anúncios, espaços, Monetag, agentes, financeiro, logs).
- `constants.ts` (`packages/shared/src/constants.ts`) — Formatos Monetag e geração determinística dos 100 agentes nas 9 funções.
- `validation.ts` (`packages/shared/src/validation.ts`) — Validação de URLs, extração de meta tag Monetag e formatação monetária.
- `index.ts` (`packages/shared/src/index.ts`) — Exportação central do pacote.

## 3. Banco de Dados — `database/` (2 arquivos)

- `001_initial_schema.sql` (`database/migrations/001_initial_schema.sql`) — Criação das 17 tabelas relacionais e índices no PostgreSQL. Usado por `migrate.ts`.
- `001_initial_seed.sql` (`database/seeds/001_initial_seed.sql`) — Configurações neutras, registro base Monetag e espaços iniciais. Usado por `seed.ts`.

## 4. Backend REST API — `services/backend` (32 arquivos)

- `package.json` (`services/backend/package.json`) — Dependências Express, `pg`, `bcryptjs`, `jsonwebtoken`, `zod`, `helmet`, `cors`.
- `tsconfig.json` (`services/backend/tsconfig.json`) — Configuração `NodeNext`.
- `Dockerfile` (`services/backend/Dockerfile`) — Container de produção do Backend.
- `env.ts` (`services/backend/src/config/env.ts`) — Validação Zod de variáveis de ambiente.
- `database.ts` (`services/backend/src/config/database.ts`) — Pool PostgreSQL e transações.
- `logger.ts` (`services/backend/src/utils/logger.ts`) — Gravação persistente em `system_logs`.
- `crypto.ts` (`services/backend/src/utils/crypto.ts`) — Hash `bcryptjs`, SHA-256 e AES-256-GCM.
- `auth.ts` (`services/backend/src/middleware/auth.ts`) — Guarda JWT + sessão ativa + papéis RBAC.
- `errorHandler.ts` (`services/backend/src/middleware/errorHandler.ts`) — Tratamento global de erros e 404.
- `rateLimiter.ts` (`services/backend/src/middleware/rateLimiter.ts`) — Limitação de taxa por rota.
- `migrate.ts` (`services/backend/src/db/migrate.ts`) — Executor idempotente de migrações SQL.
- `seed.ts` (`services/backend/src/db/seed.ts`) — Seed inicial + super admin + 100 agentes.
- `ivtService.ts` (`services/backend/src/services/ivtService.ts`) — Auditoria anti-IVT para eventos do ADVIEW.
- `monetagService.ts` (`services/backend/src/services/monetagService.ts`) — Leitura, gravação e verificação técnica Monetag.
- `health.ts` (`services/backend/src/routes/health.ts`) — `GET /api/health`.
- `auth.ts` (`services/backend/src/routes/auth.ts`) — Login, logout, perfil e troca de senha.
- `publicAdview.ts` (`services/backend/src/routes/publicAdview.ts`) — Entrega pública para ADVIEW, `/api/public/sw.js`, eventos e contato.
- `campaigns.ts` (`services/backend/src/routes/campaigns.ts`) — CRUD e aprovação/pausa de campanhas.
- `ads.ts` (`services/backend/src/routes/ads.ts`) — CRUD e ativação de anúncios próprios.
- `adSpaces.ts` (`services/backend/src/routes/adSpaces.ts`) — Gestão de espaços próprios e Monetag.
- `monetag.ts` (`services/backend/src/routes/monetag.ts`) — Configuração Monetag, verificação ao vivo e relatórios oficiais manuais.
- `agents.ts` (`services/backend/src/routes/agents.ts`) — Controle dos 100 agentes, histórico e execução manual.
- `monitoring.ts` (`services/backend/src/routes/monitoring.ts`) — Visão geral real dos serviços e SLA do Worker.
- `reports.ts` (`services/backend/src/routes/reports.ts`) — Relatórios separados (ADVIEW interno vs. Monetag oficial).
- `financial.ts` (`services/backend/src/routes/financial.ts`) — Indicadores e transações financeiras reais.
- `alerts.ts` (`services/backend/src/routes/alerts.ts`) — Gestão de alertas abertos/reconhecidos/resolvidos.
- `settings.ts` (`services/backend/src/routes/settings.ts`) — Configurações globais e mensagens de contato.
- `admins.ts` (`services/backend/src/routes/admins.ts`) — Gestão de administradores e anunciantes.
- `logs.ts` (`services/backend/src/routes/logs.ts`) — Consulta filtrada de `system_logs`.
- `app.ts` (`services/backend/src/app.ts`) — Montagem do app Express, CORS e Helmet.
- `server.ts` (`services/backend/src/server.ts`) — Inicialização HTTP e encerramento gracioso.
- `backend.test.ts` (`services/backend/src/tests/backend.test.ts`) — Testes unitários com `node:test`.

## 5. Worker e 100 Agentes — `services/worker` (10 arquivos)

- `package.json` (`services/worker/package.json`) — Dependências e scripts do Worker.
- `tsconfig.json` (`services/worker/tsconfig.json`) — Configuração `NodeNext`.
- `Dockerfile` (`services/worker/Dockerfile`) — Container independente 24h do Worker.
- `env.ts` (`services/worker/src/config/env.ts`) — Parâmetros de concorrência, polling e limites.
- `database.ts` (`services/worker/src/config/database.ts`) — Pool PostgreSQL dedicado ao Worker.
- `logger.ts` (`services/worker/src/utils/logger.ts`) — Logs e abertura deduplicada de alertas.
- `executors.ts` (`services/worker/src/agents/executors.ts`) — Implementação real das 9 funções operacionais dos 100 agentes.
- `taskEngine.ts` (`services/worker/src/queue/taskEngine.ts`) — Fila persistente, scheduler, recuperação de falhas, concorrência e heartbeat.
- `worker.ts` (`services/worker/src/worker.ts`) — Loop principal contínuo e shutdown gracioso.
- `worker.test.ts` (`services/worker/src/tests/worker.test.ts`) — Teste da distribuição exata dos 100 agentes.

## 6. Site Público ADVIEW — `apps/adview` (22 arquivos)

- `package.json` (`apps/adview/package.json`), `tsconfig.json` (`apps/adview/tsconfig.json`), `vite.config.ts` (`apps/adview/vite.config.ts`), `tailwind.config.js` (`apps/adview/tailwind.config.js`), `postcss.config.js` (`apps/adview/postcss.config.js`), `index.html` (`apps/adview/index.html`), `nginx.conf` (`apps/adview/nginx.conf`), `Dockerfile` (`apps/adview/Dockerfile`).
- `index.css` (`apps/adview/src/index.css`) — Tema escuro elegante e animações.
- `api.ts` (`apps/adview/src/lib/api.ts`) — Consumo público da API compartilhada e telemetria legítima.
- `Layout.tsx` (`apps/adview/src/components/Layout.tsx`) — Cabeçalho e rodapé institucional.
- `VideoPlayer.tsx` (`apps/adview/src/components/VideoPlayer.tsx`) — Player sequencial em destaque conforme políticas de autoplay.
- `AdCard.tsx` (`apps/adview/src/components/AdCard.tsx`) — Card com detecção real de visibilidade (`IntersectionObserver`).
- `MonetagManager.tsx` (`apps/adview/src/components/MonetagManager.tsx`) — Injeção intacta de meta tag, `/sw.js`, scripts oficiais e Direct Links Monetag.
- `HomePage.tsx` (`apps/adview/src/pages/HomePage.tsx`) — Vitrine pública imediata de publicidade.
- `AboutPage.tsx` (`apps/adview/src/pages/AboutPage.tsx`) — Página informativa original.
- `PrivacyPage.tsx` (`apps/adview/src/pages/PrivacyPage.tsx`) — Política de Privacidade.
- `CookiesPage.tsx` (`apps/adview/src/pages/CookiesPage.tsx`) — Política de Cookies.
- `TermsPage.tsx` (`apps/adview/src/pages/TermsPage.tsx`) — Termos de Uso.
- `ContactPage.tsx` (`apps/adview/src/pages/ContactPage.tsx`) — Formulário real de contato.
- `App.tsx` (`apps/adview/src/App.tsx`) — Rotas públicas do ADVIEW.
- `main.tsx` (`apps/adview/src/main.tsx`) — Ponto de entrada React.

## 7. Central Administrativa ADFLOW — `apps/adflow` (28 arquivos)

- `package.json` (`apps/adflow/package.json`), `tsconfig.json` (`apps/adflow/tsconfig.json`), `vite.config.ts` (`apps/adflow/vite.config.ts`), `tailwind.config.js` (`apps/adflow/tailwind.config.js`), `postcss.config.js` (`apps/adflow/postcss.config.js`), `index.html` (`apps/adflow/index.html`), `nginx.conf` (`apps/adflow/nginx.conf`), `Dockerfile` (`apps/adflow/Dockerfile`).
- `index.css` (`apps/adflow/src/index.css`) — Estilos SaaS.
- `api.ts` (`apps/adflow/src/lib/api.ts`) — Cliente HTTP autenticado JWT.
- `auth.tsx` (`apps/adflow/src/lib/auth.tsx`) — Provedor de sessão administrativa.
- `StatCard.tsx` (`apps/adflow/src/components/StatCard.tsx`) — Cartões de indicadores.
- `SidebarLayout.tsx` (`apps/adflow/src/components/SidebarLayout.tsx`) — Menu lateral azul-escuro/roxo para as 12 páginas.
- `LoginPage.tsx` (`apps/adflow/src/pages/LoginPage.tsx`) — Login restrito.
- `OverviewPage.tsx` (`apps/adflow/src/pages/OverviewPage.tsx`) — 1. Visão Geral.
- `AdsPage.tsx` (`apps/adflow/src/pages/AdsPage.tsx`) — 2. Anúncios.
- `CampaignsPage.tsx` (`apps/adflow/src/pages/CampaignsPage.tsx`) — 3. Campanhas.
- `MonetagPage.tsx` (`apps/adflow/src/pages/MonetagPage.tsx`) — 4. Integração Monetag.
- `AgentsPage.tsx` (`apps/adflow/src/pages/AgentsPage.tsx`) — 5. Painel dos 100 Agentes.
- `MonitoringPage.tsx` (`apps/adflow/src/pages/MonitoringPage.tsx`) — 6. Monitoramento.
- `ReportsPage.tsx` (`apps/adflow/src/pages/ReportsPage.tsx`) — 7. Relatórios.
- `FinancialPage.tsx` (`apps/adflow/src/pages/FinancialPage.tsx`) — 8. Financeiro.
- `AlertsPage.tsx` (`apps/adflow/src/pages/AlertsPage.tsx`) — 9. Alertas.
- `SettingsPage.tsx` (`apps/adflow/src/pages/SettingsPage.tsx`) — 10. Configurações.
- `AdminsPage.tsx` (`apps/adflow/src/pages/AdminsPage.tsx`) — 11. Administradores.
- `LogsPage.tsx` (`apps/adflow/src/pages/LogsPage.tsx`) — 12. Logs do Sistema.
- `App.tsx` (`apps/adflow/src/App.tsx`) — Roteamento protegido.
- `main.tsx` (`apps/adflow/src/main.tsx`) — Ponto de entrada React.

## 8. Documentação — `documentation/` (3 arquivos)

- `ARQUIVOS_DO_PROJETO.md` (`documentation/ARQUIVOS_DO_PROJETO.md`) — Este inventário.
- `GUIA_DE_INSTALACAO.md` (`documentation/GUIA_DE_INSTALACAO.md`) — Instalação, testes, Monetag e deploy em nuvem.
- `COMO_EDITAR_E_ATUALIZAR.md` (`documentation/COMO_EDITAR_E_ATUALIZAR.md`) — Guia de manutenção de cada módulo.
