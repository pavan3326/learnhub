# Service: SIMULATIONS

**File:** `server/modules/simulations.ts`
**Identity:** SimStudio — interactive simulation authoring & playback

## Controllers / Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/simulations` | List simulations |
| GET | `/api/simulations/:id` | Get simulation with steps & hotspots |
| POST | `/api/simulations` | Create simulation |
| PUT | `/api/simulations/:id` | Update simulation |
| DELETE | `/api/simulations/:id` | Delete simulation |
| POST | `/api/simulations/:id/steps` | Add step |
| PUT | `/api/simulations/steps/:id` | Update step |
| DELETE | `/api/simulations/steps/:id` | Delete step |
| POST | `/api/simulations/steps/:id/hotspots` | Add hotspot |
| PUT | `/api/simulations/hotspots/:id` | Update hotspot |
| DELETE | `/api/simulations/hotspots/:id` | Delete hotspot |
| POST | `/api/simulations/:id/generate-audio` | Batch generate TTS audio |
| POST | `/api/tts/generate` | Generate single TTS audio |
| GET | `/api/tts/audio/:filename` | Serve TTS audio file |
| POST | `/api/simulations/:id/attempts` | Start simulation attempt |
| PUT | `/api/simulations/attempts/:id` | Update attempt |
| POST | `/api/simulations/attempts/:id/step-results` | Record step result |
| POST | `/api/simulations/generate-from-scorm` | AI: generate from SCORM |

## Dependencies

- **tts-service.ts** — OpenAI TTS-1 model for voice-over generation
- **ai-simulation-service.ts** — Generate simulations from SCORM via AI
- **Tables:** `simulations`, `simulation_steps`, `simulation_hotspots`, `simulation_attempts`, `simulation_step_results`, `simulation_unit_links`

## Simulation Structure

```
Simulation
├── enableVoiceOver, voiceOverSpeed (50-200%)
├── passingScore, maxAttempts
└── Steps[] (ordered)
    ├── screenshotUrl (slide image)
    ├── instruction (click instruction)
    ├── voiceOverText → voiceOverUrl (TTS MP3)
    └── Hotspots[] (interactive areas)
        ├── type: click | type | select | drag
        ├── position: x%, y%, width%, height%
        ├── voiceOverText → voiceOverUrl
        └── feedbackCorrect, feedbackIncorrect
```

## TTS Pipeline

1. Author writes `voiceOverText` per step/hotspot
2. `POST /generate-audio` → batch generates MP3 via OpenAI TTS-1 (voice: nova)
3. Files stored in `./storage/tts/` with SHA256-based deduplication
4. Client prefers audio file; falls back to browser `speechSynthesis`
