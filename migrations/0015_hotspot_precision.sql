-- Hotspot coordinate precision: integer → real for sub-percent accuracy
ALTER TABLE learnhub.simulation_hotspots
  ALTER COLUMN x_percent TYPE real USING x_percent::real,
  ALTER COLUMN y_percent TYPE real USING y_percent::real,
  ALTER COLUMN width_percent TYPE real USING width_percent::real,
  ALTER COLUMN height_percent TYPE real USING height_percent::real;
