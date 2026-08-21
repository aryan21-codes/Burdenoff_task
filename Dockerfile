# -------------------------------------------------------------
# Stage 1: Base & Dependencies
# -------------------------------------------------------------
FROM oven/bun:1.2-alpine AS base
WORKDIR /app

# Copy dependency manifests
COPY package.json bun.lockb* ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma client
RUN bun install --frozen-lockfile || bun install
RUN bunx prisma generate

# -------------------------------------------------------------
# Stage 2: Build & Production Image
# -------------------------------------------------------------
FROM oven/bun:1.2-alpine AS release
WORKDIR /app

# Copy dependencies and Prisma artifacts from base
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/prisma ./prisma
COPY package.json ./
COPY tsconfig.json ./
COPY src ./src

# Expose default GraphQL server port
EXPOSE 4000

ENV NODE_ENV=production
ENV PORT=4000

# Run migrations and start GraphQL API service
CMD ["sh", "-c", "bunx prisma migrate deploy && bun run src/index.ts"]
