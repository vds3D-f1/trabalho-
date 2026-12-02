# Como Editar e Atualizar o Ecossistema

## 1. Alterar o Site Público ADVIEW

- **Visual, cores e layout geral:** `apps/adview/tailwind.config.js`, `apps/adview/src/index.css` e `apps/adview/src/components/Layout.tsx`.
- **Player de vídeo sequencial:** `apps/adview/src/components/VideoPlayer.tsx`.
- **Cards de campanhas:** `apps/adview/src/components/AdCard.tsx`.
- **Página inicial:** `apps/adview/src/pages/HomePage.tsx`.
- **Páginas legais/contato:** `apps/adview/src/pages/PrivacyPage.tsx`, `CookiesPage.tsx`, `TermsPage.tsx`, `AboutPage.tsx`, `ContactPage.tsx`.

## 2. Alterar o Painel Administrativo ADFLOW

- **Menu lateral e navegação:** `apps/adflow/src/components/SidebarLayout.tsx` e `apps/adflow/src/App.tsx`.
- **Chamadas à API:** `apps/adflow/src/lib/api.ts`.
- **Páginas específicas:** edite o arquivo correspondente em `apps/adflow/src/pages/` (`OverviewPage.tsx`, `AdsPage.tsx`, `CampaignsPage.tsx`, `MonetagPage.tsx`, `AgentsPage.tsx`, `MonitoringPage.tsx`, `ReportsPage.tsx`, `FinancialPage.tsx`, `AlertsPage.tsx`, `SettingsPage.tsx`, `AdminsPage.tsx`, `LogsPage.tsx`).

## 3. Alterar Integração Monetag

- **Formatos aceitos e metadados:** `packages/shared/src/constants.ts`.
- **Renderização pública no ADVIEW (meta tag, sw.js, scripts):** `apps/adview/src/components/MonetagManager.tsx` e proxy `/sw.js` em `apps/adview/nginx.conf` e `apps/adview/vite.config.ts`.
- **Verificação técnica no Backend:** `services/backend/src/services/monetagService.ts` e `services/backend/src/routes/monetag.ts`.

## 4. Alterar os 100 Agentes Operacionais e o Worker

- **Lista e distribuição das 9 funções:** `packages/shared/src/constants.ts` (`AGENT_ROLE_DISTRIBUTION` e `build100AgentBlueprints`).
- **Lógica executada por cada função:** `services/worker/src/agents/executors.ts`.
- **Fila, recuperação após queda e concorrência:** `services/worker/src/queue/taskEngine.ts` e variáveis `WORKER_*` no `.env`.

## 5. Alterar Banco de Dados e API Backend

- **Novas tabelas/colunas:** crie uma nova migration sequencial em `database/migrations/002_nome.sql` (nunca altere uma migration já aplicada em produção) e rode `npm run db:migrate`.
- **Novas rotas REST:** adicione um arquivo em `services/backend/src/routes/` e registre-o em `services/backend/src/app.ts`.
- **Regras Anti-IVT:** `services/backend/src/services/ivtService.ts`.
