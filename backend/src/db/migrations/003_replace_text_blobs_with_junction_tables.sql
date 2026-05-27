-- Migration 003: Replace text blob fields with junction tables
-- Removes: player_profiles.other_games, .languages, .roles
-- Removes: creator_profiles.content_types
-- Adds: player_games, player_languages, player_roles, creator_content_types

BEGIN;

-- ============================================================
-- Step 1: Create junction tables
-- ============================================================

CREATE TABLE player_games (
  player_profile_id UUID NOT NULL REFERENCES player_profiles(id) ON DELETE CASCADE,
  game VARCHAR(100) NOT NULL,
  PRIMARY KEY (player_profile_id, game)
);

CREATE TABLE player_languages (
  player_profile_id UUID NOT NULL REFERENCES player_profiles(id) ON DELETE CASCADE,
  language VARCHAR(50) NOT NULL,
  PRIMARY KEY (player_profile_id, language)
);

CREATE TABLE player_roles (
  player_profile_id UUID NOT NULL REFERENCES player_profiles(id) ON DELETE CASCADE,
  role_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (player_profile_id, role_name)
);

CREATE TABLE creator_content_types (
  creator_profile_id UUID NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  content_type VARCHAR(100) NOT NULL,
  PRIMARY KEY (creator_profile_id, content_type)
);

-- ============================================================
-- Step 2: Migrate existing text blob data into junction tables
-- ============================================================

-- Migrate player other_games -> player_games
INSERT INTO player_games (player_profile_id, game)
SELECT pp.id, TRIM(game_entry)
FROM player_profiles pp,
     UNNEST(STRING_TO_ARRAY(pp.other_games, ',')) AS game_entry
WHERE pp.other_games IS NOT NULL AND TRIM(game_entry) <> '';

-- Migrate player languages -> player_languages
INSERT INTO player_languages (player_profile_id, language)
SELECT pp.id, TRIM(lang_entry)
FROM player_profiles pp,
     UNNEST(STRING_TO_ARRAY(pp.languages, ',')) AS lang_entry
WHERE pp.languages IS NOT NULL AND TRIM(lang_entry) <> '';

-- Migrate player roles -> player_roles
INSERT INTO player_roles (player_profile_id, role_name)
SELECT pp.id, TRIM(role_entry)
FROM player_profiles pp,
     UNNEST(STRING_TO_ARRAY(pp.roles, ',')) AS role_entry
WHERE pp.roles IS NOT NULL AND TRIM(role_entry) <> '';

-- Migrate creator content_types -> creator_content_types
INSERT INTO creator_content_types (creator_profile_id, content_type)
SELECT cp.id, TRIM(ct_entry)
FROM creator_profiles cp,
     UNNEST(STRING_TO_ARRAY(cp.content_types, ',')) AS ct_entry
WHERE cp.content_types IS NOT NULL AND TRIM(ct_entry) <> '';

-- ============================================================
-- Step 3: Drop old text blob columns
-- ============================================================

ALTER TABLE player_profiles DROP COLUMN IF EXISTS other_games;
ALTER TABLE player_profiles DROP COLUMN IF EXISTS languages;
ALTER TABLE player_profiles DROP COLUMN IF EXISTS roles;
ALTER TABLE creator_profiles DROP COLUMN IF EXISTS content_types;

-- ============================================================
-- Step 4: Add indexes on junction tables
-- ============================================================

CREATE INDEX ON player_games(game);
CREATE INDEX ON player_languages(language);
CREATE INDEX ON player_roles(role_name);

COMMIT;
