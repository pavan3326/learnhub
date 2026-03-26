# SIMULATIONS — Deployment

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection | Yes |
| `OPENAI_API_KEY` | TTS generation & SCORM-to-sim AI | Yes |
| `TTS_STORAGE_DIR` | TTS audio file storage | No (default: `./storage/tts`) |

## Notes
- TTS files deduplicated by SHA256 hash of input text
- Voice: OpenAI TTS-1 "nova" voice
- Audio served as static files from storage directory
