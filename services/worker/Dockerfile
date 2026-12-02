FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY services/worker/package.json ./services/worker/

RUN npm install --workspace=@adflow/shared --workspace=@adflow/worker --include-workspace-root=false

COPY packages/shared ./packages/shared
COPY services/worker ./services/worker

RUN npm run build:worker

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/services/worker/package.json ./services/worker/
COPY --from=builder /app/services/worker/dist ./services/worker/dist

CMD ["node", "services/worker/dist/worker.js"]
