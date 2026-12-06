-- Creates the two tables the video player uses (video resume position and bookmarks). They are declared in
-- shared/schema.ts (videoWatchProgress, videoBookmarks) but were never created, so every video progress save
-- and bookmark call failed. Columns, defaults and keys mirror the schema; the index mirrors document_view_progress.
-- Additive only, safe to re-run.
BEGIN;
CREATE TABLE IF NOT EXISTS learnhub.video_watch_progress (
  progress_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES learnhub.users(id),
  unit_id          uuid NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  block_index      integer NOT NULL DEFAULT 0,
  "current_time"   integer NOT NULL DEFAULT 0,
  duration         integer NOT NULL DEFAULT 0,
  percent_watched  integer NOT NULL DEFAULT 0,
  max_reached_time integer NOT NULL DEFAULT 0,
  playback_speed   text DEFAULT '1',
  volume           text DEFAULT '1',
  last_watched_at  timestamptz DEFAULT now(),
  created_at       timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_video_progress_user_unit ON learnhub.video_watch_progress (user_id, unit_id, block_index);

CREATE TABLE IF NOT EXISTS learnhub.video_bookmarks (
  bookmark_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES learnhub.users(id),
  unit_id      uuid NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  block_index  integer NOT NULL DEFAULT 0,
  "timestamp"  integer NOT NULL,
  note         text DEFAULT '',
  created_at   timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_video_bookmarks_user_unit ON learnhub.video_bookmarks (user_id, unit_id, block_index);
COMMIT;
