-- Add voice_over_url columns for pre-generated TTS audio files
ALTER TABLE learnhub.simulation_steps ADD COLUMN IF NOT EXISTS voice_over_url TEXT;
ALTER TABLE learnhub.simulation_hotspots ADD COLUMN IF NOT EXISTS voice_over_url TEXT;
-- Also ensure next_step_id exists on hotspots (was missing from initial migration)
ALTER TABLE learnhub.simulation_hotspots ADD COLUMN IF NOT EXISTS next_step_id uuid;
