# syntax=docker/dockerfile:1.7
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Next rewrites are compiled at BUILD time; this name exists on academy_default.
ARG BACKEND_INTERNAL_URL=http://academy_api_release:8080
ENV BACKEND_INTERNAL_URL=${BACKEND_INTERNAL_URL}
ENV LARAVEL_API_URL=http://academy_api_release:8080/api
ENV NODE_ENV=production
RUN npm run build \
    && node -e 'const r = require("./.next/routes-manifest.json").rewrites; const all=Object.values(r).flat(); if(!all.some(x=>x.source==="/storage/:path*"&&x.destination==="http://academy_api_release:8080/storage/:path*")) process.exit(1); console.log("Production rewrite verified")' \
    && test -f .next/standalone/server.js

FROM node:22-alpine AS production

# Apply available Alpine security patches.
# npm, npx, Corepack and Yarn are build-time tools.
# The standalone Next.js server needs only Node.js at runtime.
RUN apk upgrade --no-cache \
    && rm -rf \
       /usr/local/lib/node_modules/npm \
       /usr/local/lib/node_modules/corepack \
       /opt/yarn-v1.22.22 \
    && rm -f \
       /usr/local/bin/npm \
       /usr/local/bin/npx \
       /usr/local/bin/corepack \
       /usr/local/bin/yarn \
       /usr/local/bin/yarnpkg

WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    BACKEND_INTERNAL_URL=http://academy_api_release:8080 \
    LARAVEL_API_URL=http://academy_api_release:8080/api
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
RUN mkdir -p /app/.next/cache && chown -R node:node /app/.next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]
