# ── Production image ────────────────────────────────────────
# dist/ is pre-built by CI and included in the deploy archive
FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --legacy-peer-deps

# Copy pre-built output (server bundle + client static files)
COPY dist/ ./dist/

# Create persistent storage directory for uploads and SCORM packages
RUN mkdir -p /app/storage/uploads /app/storage/scorm

EXPOSE 5000
ENV PORT=5000

# Storage config — set via docker run -e or .env
# For GCS: STORAGE_PROVIDER=gcs, GCS_PROJECT_ID, GCS_BUCKET_NAME
# For local: STORAGE_PROVIDER=local, LOCAL_STORAGE_PATH=/app/storage
# SCORM packages are always extracted locally for serving
ENV SCORM_EXTRACT_PATH=/app/storage/scorm

# Create storage directory for SCORM extraction (needed even with GCS)
RUN mkdir -p /app/storage/scorm
VOLUME ["/app/storage"]

CMD ["node", "dist/index.cjs"]
