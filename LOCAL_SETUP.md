# LearnHub - Local Development Setup

This guide explains how to download and run the LearnHub LMS application on your local machine.

## Prerequisites

- Node.js 18+ (recommended: Node.js 20)
- npm 9+
- PostgreSQL database (can use your existing external database or set up a local one)

## Step 1: Download the Code

### Option A: Download from Replit
1. In your Replit workspace, click the three dots menu (...)
2. Select "Download as zip"
3. Extract the zip file to your local folder

### Option B: If using Git
```bash
git clone <your-repo-url>
cd learnhub
```

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Configure Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# ===========================================
# DATABASE CONFIGURATION
# ===========================================
# Option 1: Use your existing external PostgreSQL database
DATABASE_HOST=34.46.225.176
DATABASE_PORT=5432
DATABASE_NAME=click_analytics
DATABASE_USERNAME=your_username
DATABASE_PASSWORD=your_password
DATABASE_SCHEMA=learnhub

# Option 2: Use a local PostgreSQL database
# DATABASE_HOST=localhost
# DATABASE_PORT=5432
# DATABASE_NAME=learnhub
# DATABASE_USERNAME=postgres
# DATABASE_PASSWORD=your_local_password
# DATABASE_SCHEMA=public

# ===========================================
# STORAGE CONFIGURATION (for file uploads)
# ===========================================
# For local development, use filesystem storage
STORAGE_PROVIDER=local
LOCAL_STORAGE_PATH=./storage
LOCAL_STORAGE_URL=http://localhost:5000/storage

# ===========================================
# SESSION CONFIGURATION
# ===========================================
SESSION_SECRET=your-random-secret-key-here

# ===========================================
# SSO LAUNCH (integrated journey from an external app)
# ===========================================
# Shared secret used to verify HS256 launch tokens signed by a trusted
# external app (e.g. the RM Portal). The SAME value must be configured in
# the external app. Generate one with:
#   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
SSO_SHARED_SECRET=your-sso-shared-secret-here

# ===========================================
# SERVER CONFIGURATION
# ===========================================
PORT=5000
NODE_ENV=development
```

## Step 4: Create Local Storage Directory

```bash
mkdir -p storage/uploads
```

## Step 5: Configure Static File Serving for Local Storage

For local storage to work, add this route in your Express app. Open `server/routes.ts` and ensure static file serving is configured (this may already be set up).

If not present, you'll need to add static file serving for the storage folder.

## Step 6: Database Setup

### If Using Your Existing External Database
The database schema should already be set up. No changes needed.

### If Setting Up a New Local PostgreSQL Database

1. Create the database:
```bash
createdb learnhub
```

2. Push the schema:
```bash
npm run db:push
```

## Step 7: Run the Application

### Development Mode (with hot reload)
```bash
npm run dev
```

### Production Build
```bash
# Build the application
npm run build

# Start production server
npm start
```

## Step 8: Access the Application

Open your browser and navigate to:
```
http://localhost:5000
```

## NPM Commands Reference

| Command | Description |
|---------|-------------|
| `npm install` | Install all dependencies |
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run db:push` | Push schema changes to database |
| `npm run check` | Run TypeScript type checking |

## Troubleshooting

### Database Connection Issues
- Verify your database credentials in `.env`
- Ensure PostgreSQL is running and accessible
- Check if the database and schema exist

### Storage/Upload Issues
- Ensure the `storage` directory exists and is writable
- Check `STORAGE_PROVIDER=local` is set in `.env`
- Verify `LOCAL_STORAGE_PATH` points to the correct directory

### Port Already in Use
- Change `PORT` in `.env` to a different port (e.g., 3000)
- Kill any process using port 5000: `lsof -ti:5000 | xargs kill`

### Module Not Found Errors
- Delete `node_modules` folder and run `npm install` again
- Ensure you're using Node.js 18+

## Cloud Deployment Options

### Google Cloud Storage
Set these environment variables:
```env
STORAGE_PROVIDER=gcs
GCS_PROJECT_ID=your-project-id
GCS_KEY_FILE=/path/to/service-account.json
GCS_BUCKET_NAME=your-bucket-name
PUBLIC_OBJECT_SEARCH_PATHS=/your-bucket-name/public
```

### AWS S3
First install AWS SDK:
```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

Then uncomment the AWS S3 code in `server/replit_integrations/object_storage/objectStorage.ts`

Set these environment variables:
```env
STORAGE_PROVIDER=s3
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name
```

## Directory Structure

```
learnhub/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom hooks
│   │   └── lib/            # Utilities
├── server/                 # Express backend
│   ├── routes.ts           # API routes
│   ├── storage.ts          # Data access layer
│   └── replit_integrations/# Storage providers
├── shared/                 # Shared code
│   └── schema.ts           # Database schema & types
├── storage/                # Local file storage (when using local provider)
└── .env                    # Environment variables (create this)
```
