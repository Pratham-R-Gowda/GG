-- Migration 005: Add full-text search vector to player_profiles

BEGIN;

ALTER TABLE player_profiles
  ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(gamer_tag, '') || ' ' || coalesce(about_me, ''))
  ) STORED;

CREATE INDEX ON player_profiles USING GIN(search_vector);

COMMIT;
