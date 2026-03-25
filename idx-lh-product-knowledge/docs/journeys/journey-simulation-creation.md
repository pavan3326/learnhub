# Journey J6: Simulation Creation

## Overview
A CMS author uses SimStudio to create an AI-powered simulation with scenario, avatar, TTS voice-over, and interactive branching. The simulation is attached to a learning unit.

## Steps

### Step 1: Open SimStudio
- **Actor:** CMS Author
- **Screen:** `/cms/simulations`
- **API:** `GET /api/cms/simulations`
- **Service:** `simulations.ts`
- **Result:** SimStudio dashboard with existing simulations

### Step 2: Create Simulation
- **Actor:** CMS Author
- **Screen:** `/cms/simulations/new`
- **API:** `POST /api/cms/simulations`
- **Service:** `simulations.ts`
- **Tables:** `cms_simulations`
- **Result:** New simulation in draft state

### Step 3: Configure Scenario
- **Actor:** CMS Author
- **Screen:** Simulation editor
- **API:** `PATCH /api/cms/simulations/:id`
- **Service:** `simulations.ts`
- **Tables:** `cms_simulations`
- **Result:** Scenario title, description, context, persona name, difficulty set

### Step 4: Add Simulation Steps
- **Actor:** CMS Author
- **Screen:** Step builder (dialogue tree)
- **API:** `POST /api/cms/simulations/:id/steps`
- **Service:** `simulations.ts`
- **Tables:** `cms_simulation_steps`
- **Result:** Steps with dialogue, prompt, expected response, branching logic

### Step 5: Generate TTS Voice-Over
- **Actor:** CMS Author
- **Screen:** "Generate Audio" button per step
- **API:** `POST /api/cms/simulations/:id/tts`
- **Service:** `simulations.ts` → `tts-service.ts`
- **Dependencies:** OpenAI TTS API
- **Result:** Audio files generated and linked to simulation steps

### Step 6: Publish Simulation
- **Actor:** CMS Author
- **API:** `PATCH /api/cms/simulations/:id` (status → published)
- **Service:** `simulations.ts`
- **Tables:** `cms_simulations`
- **Result:** Simulation available to link to learning units

### Step 7: Link to Learning Unit
- **Actor:** CMS Author
- **Screen:** `/cms/units/:id`
- **API:** `PATCH /api/cms/units/:id` (set simulation reference)
- **Service:** `cms-content.ts`
- **Tables:** `cms_learning_units`
- **Result:** Unit configured as simulation type

### Step 8: Learner Plays Simulation
- **Actor:** Learner
- **Screen:** `/learn/simulation/:id`
- **API:** `GET /api/learner/simulations/:id` → `POST /api/learner/simulations/:id/respond`
- **Service:** `simulations.ts` (learner endpoints)
- **Tables:** `simulation_attempts`, `simulation_responses`
- **Result:** Interactive dialogue with AI evaluation of responses

## Sequence Diagram

```
CMS Author      Server           Database         OpenAI TTS
  │                │                │                │
  │ POST simulation│                │                │
  │ ──────────────►│ INSERT sim     │                │
  │                │ ──────────────►│                │
  │                │                │                │
  │ POST steps     │                │                │
  │ ──────────────►│ INSERT steps   │                │
  │                │ ──────────────►│                │
  │                │                │                │
  │ POST /tts      │                │                │
  │ ──────────────►│ Generate audio ─────────────────►│
  │                │ ◄─────────────────────────────── │
  │                │ Store audio URL│                │
  │                │ ──────────────►│                │
  │                │                │                │
  │ PATCH publish  │                │                │
  │ ──────────────►│ UPDATE status  │                │
  │                │ ──────────────►│                │
```
