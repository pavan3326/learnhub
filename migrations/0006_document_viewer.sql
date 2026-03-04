-- Document View Progress table
CREATE TABLE IF NOT EXISTS learnhub.document_view_progress (
  progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  unit_id UUID NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  block_index INTEGER NOT NULL DEFAULT 0,
  current_page INTEGER NOT NULL DEFAULT 1,
  total_pages INTEGER NOT NULL DEFAULT 0,
  percent_viewed INTEGER NOT NULL DEFAULT 0,
  max_page_reached INTEGER NOT NULL DEFAULT 1,
  pages_viewed TEXT DEFAULT '[]',
  last_viewed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document Notes table
CREATE TABLE IF NOT EXISTS learnhub.document_notes (
  note_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES learnhub.users(id),
  unit_id UUID NOT NULL REFERENCES learnhub.cms_learning_units(unit_id),
  block_index INTEGER NOT NULL DEFAULT 0,
  page_number INTEGER,
  note_type TEXT NOT NULL DEFAULT 'note',
  content TEXT NOT NULL DEFAULT '',
  selected_text TEXT,
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_doc_progress_user_unit ON learnhub.document_view_progress(user_id, unit_id, block_index);
CREATE INDEX IF NOT EXISTS idx_doc_notes_user_unit ON learnhub.document_notes(user_id, unit_id, block_index);
