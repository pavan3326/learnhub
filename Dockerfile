# ── Production image ────────────────────────────────────────
# dist/ is pre-built by CI and included in the deploy archive
FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy pre-built output (server bundle + client static files)
COPY dist/ ./dist/

EXPOSE 5000
ENV PORT=5000

CMD ["node", "dist/index.cjs"]
