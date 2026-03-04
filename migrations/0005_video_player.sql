-- Video Watch Progress: resume-from-last-position & granular watch tracking
CREATE TABLE IF NOT EXISTS learnhub.video_watch_progress (
  progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  unit_id UUID NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  block_index INTEGER NOT NULL DEFAULT 0,
  current_time INTEGER NOT NULL DEFAULT 0,
  duration INTEGER NOT NULL DEFAULT 0,
  percent_watched INTEGER NOT NULL DEFAULT 0,
  max_reached_time INTEGER NOT NULL DEFAULT 0,
  playback_speed TEXT DEFAULT '1',
  volume TEXT DEFAULT '1',
  last_watched_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, unit_id, block_index)
);

CREATE INDEX IF NOT EXISTS idx_vwp_user_unit ON learnhub.video_watch_progress(user_id, unit_id);

-- Video Bookmarks: timestamp-based notes on videos
CREATE TABLE IF NOT EXISTS learnhub.video_bookmarks (
  bookmark_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  unit_id UUID NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  block_index INTEGER NOT NULL DEFAULT 0,
  "timestamp" INTEGER NOT NULL,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vbm_user_unit ON learnhub.video_bookmarks(user_id, unit_id, block_index);
