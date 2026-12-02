FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY services/backend/package.json ./services/backend/

RUN npm install --workspace=@adflow/shared --workspace=@adflow/backend --include-workspace-root=false

COPY packages/shared ./packages/shared
COPY services/backend ./services/backend
COPY database ./database

RUN npm run build:backend

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/services/backend/package.json ./services/backend/
COPY --from=builder /app/services/backend/dist ./services/backend/dist
COPY --from=builder /app/database ./database

EXPOSE 4000
CMD ["node", "services/backend/dist/server.js"]
