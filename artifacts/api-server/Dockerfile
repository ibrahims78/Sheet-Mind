FROM node:20-alpine AS base
RUN apk add --no-cache chromium
ENV CHROME_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_DOWNLOAD=true

WORKDIR /app
RUN npm install -g pnpm@9

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY lib/ ./lib/
COPY artifacts/api-server/ ./artifacts/api-server/

RUN pnpm install --frozen-lockfile

FROM base AS builder
RUN pnpm --filter @workspace/api-server run build

FROM node:20-alpine AS production
RUN apk add --no-cache chromium
ENV CHROME_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV NODE_ENV=production

WORKDIR /app
COPY --from=builder /app/artifacts/api-server/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 5005
CMD ["node", "--enable-source-maps", "dist/index.mjs"]
