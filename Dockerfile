FROM node:22-bookworm-slim AS base
WORKDIR /app
# Prisma necesita OpenSSL para aplicar las migraciones.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/* \
  && npm install -g pnpm@12.21.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm prisma generate && pnpm build

FROM base
ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --prod
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY shared ./shared
COPY server ./server
COPY --from=build /app/generated ./generated
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node --import tsx server/index.ts"]
