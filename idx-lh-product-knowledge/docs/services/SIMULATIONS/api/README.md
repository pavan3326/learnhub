# SIMULATIONS — API Reference

> **Module:** `server/modules/simulations.ts` | **Endpoints:** 18

## Simulation CRUD

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/simulations` | List simulations | Yes |
| GET | `/api/simulations/published` | Published sims | No |
| GET | `/api/simulations/:simulationId` | Sim detail | No |
| GET | `/api/simulations/:simulationId/full` | Sim full data | No |
| POST | `/api/simulations` | Create simulation | Yes |
| PUT | `/api/simulations/:simulationId` | Update sim | Yes |
| DELETE | `/api/simulations/:simulationId` | Delete sim | Yes |

## Steps

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/simulations/:simulationId/steps` | Steps | No |
| POST | `/api/simulations/:simulationId/steps` | Add step | Yes |
| PUT | `/api/simulation-steps/:stepId` | Update step | Yes |
| DELETE | `/api/simulation-steps/:stepId` | Delete step | Yes |
| POST | `/api/simulations/:simulationId/reorder-steps` | Reorder | Yes |

## Hotspots

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/simulation-steps/:stepId/hotspots` | Hotspots | No |
| POST | `/api/simulation-steps/:stepId/hotspots` | Add hotspot | Yes |
| PUT | `/api/simulation-hotspots/:hotspotId` | Update hotspot | Yes |
| DELETE | `/api/simulation-hotspots/:hotspotId` | Delete hotspot | Yes |

## TTS & AI

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| POST | `/api/simulations/:id/generate-audio` | Batch TTS | Yes |
| POST | `/api/simulations/generate-from-scorm` | AI generate from SCORM | Yes |
