# Website + CRM in one image (Next.js standalone server). Built and started by deploy/deploy.sh.
FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

# Written into the pages at build time: changing one of these means building again (deploy.sh does).
ARG NEXT_PUBLIC_SITE_URL
ARG APP_ENV=production
ARG SITE_NOINDEX=
ARG REVELATEUR_ENABLED=
# No real secret and no database here: the build needs neither. The real values come at start-up.
RUN test -n "$NEXT_PUBLIC_SITE_URL" || { echo "NEXT_PUBLIC_SITE_URL is required"; exit 1; }; \
    DATABASE_URL=postgres://build:build@127.0.0.1:1/none \
    BETTER_AUTH_SECRET=build-only-placeholder-never-used-at-run-time \
    npm run build
# The database scripts as single files, so the final image needs neither tsx nor the full node_modules.
RUN npx esbuild migrate=src/server/db/migrate.ts seed=src/server/db/seed.ts \
      --bundle --platform=node --target=node24 --format=esm --outdir=tools-out --out-extension:.js=.mjs \
      --banner:js='import{createRequire as __cr}from"node:module";const require=__cr(import.meta.url);'

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 FILES_DIR=/files
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/tools-out /app/deploy/tools ./tools/
# A new volume mounted on /files takes over this owner, so the app can write to it.
RUN mkdir /files && chown node:node /files
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=4 CMD ["node", "tools/health.mjs"]
# Database changes first; if one fails the app does not start.
CMD ["sh", "-c", "node tools/migrate.mjs && exec node server.js"]
