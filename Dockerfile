# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --no-audit --no-fund

FROM deps AS builder
ENV NEXT_TELEMETRY_DISABLED=1 JP_STANDALONE=1
COPY . .
# No production DSN, administrator password, Google Fonts request or live DB.
RUN ./node_modules/.bin/next typegen && ./node_modules/.bin/tsc --noEmit --pretty false && npm run build && node deploy/build-bootstrap.mjs

FROM node:22-bookworm-slim AS runtime
ARG REVISION=local
LABEL org.opencontainers.image.title="Juegos Pirata" org.opencontainers.image.url="https://juegospirata.com" org.opencontainers.image.revision=$REVISION
WORKDIR /app
ENV NODE_ENV=production APP_ENV=production NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 PORT=3000 SITE_URL=https://juegospirata.com UPLOAD_DIR=/app/data/uploads \
    DB_POOL_MAX=4 NODE_OPTIONS=--max-old-space-size=320 APP_REVISION=$REVISION
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/DEPLOYMENT.md /app/docker-compose.yml ./
COPY --from=builder /app/.build/bootstrap.cjs ./deploy/bootstrap.cjs
COPY --from=builder /app/deploy/start.sh /app/deploy/healthcheck.mjs ./deploy/
COPY --from=builder /app/node_modules/@fontsource-variable/inter/LICENSE ./licenses/Inter.txt
COPY --from=builder /app/node_modules/@fontsource-variable/space-grotesk/LICENSE ./licenses/Space-Grotesk.txt
COPY --from=builder /app/node_modules/@fontsource-variable/jetbrains-mono/LICENSE ./licenses/JetBrains-Mono.txt
RUN mkdir -p /app/data/uploads /app/.next/cache && chown -R node:node /app/data /app/.next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=6s --start-period=60s --retries=3 CMD ["node", "deploy/healthcheck.mjs"]
ENTRYPOINT ["/bin/sh", "/app/deploy/start.sh"]
CMD ["node", "server.js"]
