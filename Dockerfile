
# Stage 1: Build and Migration Environment
FROM node:24-bookworm-slim AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci --legacy-peer-deps

COPY . .

RUN npm run build


# Stage 2: Production Runtime
FROM node:24-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --omit=dev --legacy-peer-deps

COPY --from=builder /app/dist ./dist

RUN groupadd --system --gid 1001 nestjs \
 && useradd --system --uid 1001 --gid nestjs nestjs \
 && mkdir -p /app/uploads \
 && chown -R nestjs:nestjs /app

RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx 

USER nestjs

EXPOSE 4000

CMD ["npm", "run", "start:prod"]
