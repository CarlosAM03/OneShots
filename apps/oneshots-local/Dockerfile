FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
COPY package.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
# Gate H0: lockfile se genera/verifica en primer npm install; no afirmar build reproducible antes.
COPY . .
RUN if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
RUN npm run db:validate && npm run build && npm test
FROM build AS runtime
ENV NODE_ENV=production
USER node
CMD ["npm","start"]

