# ── Production image ────────────────────────────────────────
# dist/ is pre-built by CI and included in the deploy archive
FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy pre-built output (server bundle + client static files)
COPY dist/ ./dist/

# Create persistent storage directory for uploads and SCORM packages
RUN mkdir -p /app/storage/uploads /app/storage/scorm

EXPOSE 5000
ENV PORT=5000
ENV STORAGE_PROVIDER=local
ENV LOCAL_STORAGE_PATH=/app/storage
ENV SCORM_EXTRACT_PATH=/app/storage/scorm

# Mount /app/storage as a Docker volume to persist across restarts
VOLUME ["/app/storage"]

CMD ["node", "dist/index.cjs"]
