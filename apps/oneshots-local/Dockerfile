FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY . .
RUN npm ci --no-audit --no-fund
RUN npm run db:validate && npm run build && npm test
FROM build AS runtime
ENV NODE_ENV=production
USER node
CMD ["npm","start"]

