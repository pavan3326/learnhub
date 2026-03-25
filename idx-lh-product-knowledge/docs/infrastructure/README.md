# LearnHub — Infrastructure & Deployment

## Environment Matrix

| Environment | Host | Port | Database | Purpose |
|-------------|------|------|----------|---------|
| **Local Dev** | localhost | 5000 | PostgreSQL (local/cloud) | Development with Vite HMR |
| **Replit** | *.repl.co | 5000 | Neon PostgreSQL | Cloud development |
| **Docker** | container | 5000 | External PostgreSQL | Containerized deployment |
| **Production** | behind Nginx | 80/443 | PostgreSQL (managed) | Production serving |

## Docker Configuration

**File:** `/Dockerfile`

- **Base:** `node:20-slim`
- **Build:** `npm run build` (Vite client + esbuild server)
- **Runtime:** `node dist/index.js`
- **Storage Dirs:** `/app/storage/scorm`, `/app/storage/tts`, `/app/storage/uploads`
- **Env Variables:**
  - `DATABASE_URL` — PostgreSQL connection string
  - `SESSION_SECRET` — Express session secret
  - `OPENAI_API_KEY` — AI features (optional)
  - `SCORM_EXTRACT_PATH` — `/app/storage/scorm`
  - `NODE_ENV` — `production`

## Nginx Reverse Proxy

**File:** `/nginx.conf.example`

- Proxies `/*` → `http://localhost:5000`
- WebSocket upgrade support for HMR
- Static asset caching headers
- HTTPS termination (cert paths configurable)

## Local Setup

**File:** `/LOCAL_SETUP.md`

```bash
# 1. Install dependencies
npm install

# 2. Set environment variables
export DATABASE_URL="postgresql://..."
export SESSION_SECRET="..."

# 3. Run migrations
psql $DATABASE_URL -f database/schema.sql
psql $DATABASE_URL -f database/schema_additions.sql
# Run migrations/*.sql in order

# 4. Start dev server
npm run dev   # Vite + Express on :5000
```

## Build Pipeline

```
npm run build
├── Vite: client/src/ → dist/public/    (React SPA bundle)
└── esbuild: server/ → dist/index.js   (Node.js server bundle)

npm run dev
├── Vite Dev Server (HMR)              (proxied through Express)
└── tsx: server/index.ts               (TypeScript watch mode)
```

## Storage Layout (Runtime)

```
./storage/
├── scorm/           # Extracted SCORM packages (per UUID)
│   └── {packageId}/
│       ├── player.html
│       ├── data.json
│       ├── slides/
│       └── audio/
├── tts/             # Generated TTS audio files (SHA256 named)
│   └── {hash}.mp3
└── uploads/         # General file uploads
```
