-- Voice-over support for simulations
ALTER TABLE learnhub.simulations ADD COLUMN IF NOT EXISTS enable_voice_over BOOLEAN DEFAULT false;
ALTER TABLE learnhub.simulations ADD COLUMN IF NOT EXISTS voice_over_speed INTEGER DEFAULT 100;

ALTER TABLE learnhub.simulation_steps ADD COLUMN IF NOT EXISTS voice_over_text TEXT;

ALTER TABLE learnhub.simulation_hotspots ADD COLUMN IF NOT EXISTS voice_over_text TEXT;
