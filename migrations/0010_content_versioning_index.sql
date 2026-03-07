-- Content versioning index for fast version history lookups
SET search_path TO learnhub, public;

CREATE INDEX IF NOT EXISTS idx_cms_content_versions_entity 
  ON cms_content_versions(entity_type, entity_id, version_number DESC);
