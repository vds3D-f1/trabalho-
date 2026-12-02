FROM node:20-alpine AS builder
WORKDIR /app

ARG VITE_API_URL=http://localhost:4000
ARG VITE_ADVIEW_URL=http://localhost:3001
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_ADVIEW_URL=${VITE_ADVIEW_URL}

COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/adflow/package.json ./apps/adflow/

RUN npm install --workspace=@adflow/shared --workspace=@adflow/adflow --include-workspace-root=false

COPY packages/shared ./packages/shared
COPY apps/adflow ./apps/adflow

RUN npm run build:adflow

FROM nginx:1.27-alpine AS runner
COPY apps/adflow/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/adflow/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
