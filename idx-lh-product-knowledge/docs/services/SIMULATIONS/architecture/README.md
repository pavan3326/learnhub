# SIMULATIONS — Architecture

## Module Identity
- **File:** `server/modules/simulations.ts`
- **Role:** SimStudio — interactive simulation authoring & learner playback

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

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `tts-service.ts` | OpenAI TTS-1 model for voice-over |
| `ai-simulation-service.ts` | Generate simulations from SCORM via AI |

## Database Tables
`simulations`, `simulation_steps`, `simulation_hotspots`, `simulation_attempts`, `simulation_step_results`, `simulation_unit_links`
