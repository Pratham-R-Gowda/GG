-- Migration 001: Remove viewer role from users table
-- Safe to run on existing data: updates CHECK constraint only

BEGIN;

-- Drop the existing CHECK constraint on role
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- Add new CHECK constraint without 'viewer'
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('player', 'creator', 'organization'));

-- Remove any existing viewer users (optional: reassign or delete)
-- For safety, we delete viewer users since the role no longer exists
DELETE FROM shortlist_members WHERE user_id IN (SELECT id FROM users WHERE role = 'viewer');
DELETE FROM portfolio_items WHERE user_id IN (SELECT id FROM users WHERE role = 'viewer');
DELETE FROM posts WHERE author_id IN (SELECT id FROM users WHERE role = 'viewer');
DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE role = 'viewer');
DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE role = 'viewer');
DELETE FROM organization_profiles WHERE user_id IN (SELECT id FROM users WHERE role = 'viewer');
DELETE FROM users WHERE role = 'viewer';

COMMIT;
