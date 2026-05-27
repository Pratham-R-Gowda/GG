-- Migration 004: Replace follower_counts JSONB with individual integer columns

BEGIN;

-- Step 1: Add new integer columns
ALTER TABLE creator_profiles ADD COLUMN youtube_followers INTEGER DEFAULT 0;
ALTER TABLE creator_profiles ADD COLUMN twitch_followers INTEGER DEFAULT 0;
ALTER TABLE creator_profiles ADD COLUMN tiktok_followers INTEGER DEFAULT 0;

-- Step 2: Migrate existing JSONB data into new columns
UPDATE creator_profiles
SET
  youtube_followers = COALESCE((follower_counts->>'youtube')::INTEGER, 0),
  twitch_followers  = COALESCE((follower_counts->>'twitch')::INTEGER, 0),
  tiktok_followers  = COALESCE((follower_counts->>'tiktok')::INTEGER, 0)
WHERE follower_counts IS NOT NULL;

-- Step 3: Drop old JSONB column
ALTER TABLE creator_profiles DROP COLUMN IF EXISTS follower_counts;

COMMIT;
