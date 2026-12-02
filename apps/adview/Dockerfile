FROM node:20-alpine AS builder
WORKDIR /app

ARG VITE_API_URL=http://localhost:4000
ENV VITE_API_URL=${VITE_API_URL}

COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/adview/package.json ./apps/adview/

RUN npm install --workspace=@adflow/shared --workspace=@adflow/adview --include-workspace-root=false

COPY packages/shared ./packages/shared
COPY apps/adview ./apps/adview

RUN npm run build:adview

FROM nginx:1.27-alpine AS runner
COPY apps/adview/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/adview/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
