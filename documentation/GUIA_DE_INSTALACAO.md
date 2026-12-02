# Guia de Instalação, Testes e Publicação

## 1. Pré-requisitos

- Node.js 20+ e npm 10+
- PostgreSQL 15+ (local ou gerenciado em nuvem) ou Docker + Docker Compose

## 2. Instalação Local Passo a Passo

1. Crie o arquivo de ambiente a partir do modelo:

    cp .env.example .env

2. Edite `.env` com sua `DATABASE_URL`, um `JWT_SECRET` forte (mínimo 32 caracteres) e a senha inicial em `SEED_ADMIN_PASSWORD`.

3. Instale todas as dependências do monorepo:

    npm install

4. Compile os pacotes e serviços:

    npm run build

5. Execute as migrações e o seed inicial (cria tabelas, super admin e os 100 agentes no PostgreSQL):

    npm run db:migrate
    npm run db:seed

6. Execute os testes automatizados de unidade:

    npm test
    npm run typecheck

7. Inicie os 4 processos em terminais separados para desenvolvimento local:

    npm run dev:backend
    npm run dev:worker
    npm run dev:adview
    npm run dev:adflow

Endereços padrão locais:
- ADVIEW (Público): http://localhost:5173
- ADFLOW (Admin): http://localhost:5174
- Backend API: http://localhost:4000/api/health

## 3. Como Configurar a Monetag Oficial

1. Acesse o ADFLOW (http://localhost:5174) com o e-mail e senha definidos no `.env`.
2. Abra a aba **Integração Monetag** no menu lateral.
3. No painel oficial da sua conta Monetag, cadastre o domínio público do seu ADVIEW.
4. Copie a `<meta name="monetag" content="...">` oficial (ou o conteúdo do arquivo `sw.js`) e cole nos campos da seção **Configuração Geral e Verificação de Domínio**.
5. Marque **Habilitar Monetag no ADVIEW** e clique em **Salvar Configuração**.
6. Crie/edite suas zonas (MultiTag, Popunder, In-Page Push, Vignette, Direct Link) colando o código oficial intacto sem alterações e ative cada espaço desejado.
7. Clique em **Verificar Instalação Técnica no ADVIEW** para validar o funcionamento ao vivo.

Importante sobre receita Monetag: nenhuma API não-documentada ou valor fictício é gerado. Consulte seus ganhos reais no painel oficial da Monetag e registre os fechamentos na tabela de relatórios/financeiro do ADFLOW.

## 4. Funcionamento 24 Horas na Nuvem

- **VPS com Docker (Recomendado para controle total 24h):**
  Configure o `.env` na raiz e execute:

    docker compose up -d --build
    docker compose exec backend npm run db:migrate --workspace=@adflow/backend
    docker compose exec backend npm run db:seed --workspace=@adflow/backend

- **Render (`render.yaml`):**
  Importe o repositório no Render como Blueprint. Atenção: planos gratuitos do Render hibernam serviços web após inatividade e não oferecem Background Worker contínuo gratuito; para operação 24 horas ininterrupta dos 100 agentes, utilize plano pago (`starter` ou superior) no Backend, PostgreSQL e Worker.
- **Railway:**
  Crie 1 serviço PostgreSQL e 4 serviços apontando para o mesmo repositório GitHub com os respectivos Dockerfiles (`services/backend/Dockerfile`, `services/worker/Dockerfile`, `apps/adview/Dockerfile`, `apps/adflow/Dockerfile`).

## 5. Publicação no GitHub

1. Confira que `.env` NÃO está rastreado (`git status`).
2. Inicialize e envie para seu repositório:

    git init
    git add .
    git commit -m "Implementacao completa do ecossistema ADVIEW + ADFLOW"
    git branch -M main
    git remote add origin https://github.com/SEU_USUARIO/adflow-adview.git
    git push -u origin main
