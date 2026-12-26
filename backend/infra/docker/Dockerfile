# syntax=docker/dockerfile:1
# Build from the repo root: docker build -f infra/docker/Dockerfile --target <dev|runtime> .

# ---------- base ----------
FROM node:22-alpine AS base
WORKDIR /app

# ---------- dev: hot reload via tsx, source is bind-mounted ----------
FROM base AS dev
ENV NODE_ENV=development
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 4000
CMD ["npm", "run", "dev"]

# ---------- build: compile TypeScript ----------
FROM base AS build
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
# tsc does not copy the .sql files that db.service reads from __dirname
RUN npm run build && cp src/database/*.sql dist/database/

# ---------- prod deps only ----------
FROM base AS prod-deps
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---------- runtime: used for UAT and PROD ----------
FROM base AS runtime
ENV NODE_ENV=production
# config resolves uploads/data to ../../../ from dist/config => /uploads and /data
RUN mkdir -p /uploads /data && chown -R node:node /app /uploads /data
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
