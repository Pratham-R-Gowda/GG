-- Migration 002: Convert SERIAL INTEGER primary keys to UUID
-- WARNING: This is a destructive migration on existing data.
-- Run on a staging environment first. Existing integer IDs will be replaced.

BEGIN;

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- Step 1: Add new UUID columns alongside existing integer PKs
-- ============================================================

ALTER TABLE users ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE player_profiles ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE creator_profiles ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE organization_profiles ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE portfolio_items ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE posts ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE shortlists ADD COLUMN new_id UUID DEFAULT gen_random_uuid();
ALTER TABLE shortlist_members ADD COLUMN new_id UUID DEFAULT gen_random_uuid();

-- Add new UUID FK columns on child tables
ALTER TABLE player_profiles ADD COLUMN new_user_id UUID;
ALTER TABLE creator_profiles ADD COLUMN new_user_id UUID;
ALTER TABLE organization_profiles ADD COLUMN new_user_id UUID;
ALTER TABLE portfolio_items ADD COLUMN new_user_id UUID;
ALTER TABLE posts ADD COLUMN new_author_id UUID;
ALTER TABLE shortlists ADD COLUMN new_org_user_id UUID;
ALTER TABLE shortlist_members ADD COLUMN new_shortlist_id UUID;
ALTER TABLE shortlist_members ADD COLUMN new_user_id UUID;

-- ============================================================
-- Step 2: Populate new UUID FK columns from parent new_id
-- ============================================================

UPDATE player_profiles pp
SET new_user_id = u.new_id
FROM users u WHERE pp.user_id = u.id;

UPDATE creator_profiles cp
SET new_user_id = u.new_id
FROM users u WHERE cp.user_id = u.id;

UPDATE organization_profiles op
SET new_user_id = u.new_id
FROM users u WHERE op.user_id = u.id;

UPDATE portfolio_items pi
SET new_user_id = u.new_id
FROM users u WHERE pi.user_id = u.id;

UPDATE posts p
SET new_author_id = u.new_id
FROM users u WHERE p.author_id = u.id;

UPDATE shortlists s
SET new_org_user_id = u.new_id
FROM users u WHERE s.org_user_id = u.id;

UPDATE shortlist_members sm
SET new_shortlist_id = sl.new_id
FROM shortlists sl WHERE sm.shortlist_id = sl.id;

UPDATE shortlist_members sm
SET new_user_id = u.new_id
FROM users u WHERE sm.user_id = u.id;

-- ============================================================
-- Step 3: Drop old FK constraints and old PK constraints
-- ============================================================

ALTER TABLE shortlist_members DROP CONSTRAINT shortlist_members_shortlist_id_fkey;
ALTER TABLE shortlist_members DROP CONSTRAINT shortlist_members_user_id_fkey;
ALTER TABLE shortlist_members DROP CONSTRAINT shortlist_members_shortlist_id_user_id_key;
ALTER TABLE shortlists DROP CONSTRAINT shortlists_org_user_id_fkey;
ALTER TABLE posts DROP CONSTRAINT posts_author_id_fkey;
ALTER TABLE portfolio_items DROP CONSTRAINT portfolio_items_user_id_fkey;
ALTER TABLE organization_profiles DROP CONSTRAINT organization_profiles_user_id_fkey;
ALTER TABLE creator_profiles DROP CONSTRAINT creator_profiles_user_id_fkey;
ALTER TABLE player_profiles DROP CONSTRAINT player_profiles_user_id_fkey;

-- Drop old PKs
ALTER TABLE users DROP CONSTRAINT users_pkey;
ALTER TABLE player_profiles DROP CONSTRAINT player_profiles_pkey;
ALTER TABLE creator_profiles DROP CONSTRAINT creator_profiles_pkey;
ALTER TABLE organization_profiles DROP CONSTRAINT organization_profiles_pkey;
ALTER TABLE portfolio_items DROP CONSTRAINT portfolio_items_pkey;
ALTER TABLE posts DROP CONSTRAINT posts_pkey;
ALTER TABLE shortlists DROP CONSTRAINT shortlists_pkey;
ALTER TABLE shortlist_members DROP CONSTRAINT shortlist_members_pkey;

-- Drop old unique constraints
ALTER TABLE player_profiles DROP CONSTRAINT IF EXISTS player_profiles_user_id_key;
ALTER TABLE creator_profiles DROP CONSTRAINT IF EXISTS creator_profiles_user_id_key;
ALTER TABLE organization_profiles DROP CONSTRAINT IF EXISTS organization_profiles_user_id_key;

-- ============================================================
-- Step 4: Drop old integer columns, rename new UUID columns
-- ============================================================

-- users
ALTER TABLE users DROP COLUMN id;
ALTER TABLE users RENAME COLUMN new_id TO id;
ALTER TABLE users ADD PRIMARY KEY (id);
ALTER TABLE users ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- player_profiles
ALTER TABLE player_profiles DROP COLUMN id;
ALTER TABLE player_profiles DROP COLUMN user_id;
ALTER TABLE player_profiles RENAME COLUMN new_id TO id;
ALTER TABLE player_profiles RENAME COLUMN new_user_id TO user_id;
ALTER TABLE player_profiles ADD PRIMARY KEY (id);
ALTER TABLE player_profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE player_profiles ADD CONSTRAINT player_profiles_user_id_key UNIQUE (user_id);
ALTER TABLE player_profiles ADD CONSTRAINT player_profiles_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- creator_profiles
ALTER TABLE creator_profiles DROP COLUMN id;
ALTER TABLE creator_profiles DROP COLUMN user_id;
ALTER TABLE creator_profiles RENAME COLUMN new_id TO id;
ALTER TABLE creator_profiles RENAME COLUMN new_user_id TO user_id;
ALTER TABLE creator_profiles ADD PRIMARY KEY (id);
ALTER TABLE creator_profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE creator_profiles ADD CONSTRAINT creator_profiles_user_id_key UNIQUE (user_id);
ALTER TABLE creator_profiles ADD CONSTRAINT creator_profiles_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- organization_profiles
ALTER TABLE organization_profiles DROP COLUMN id;
ALTER TABLE organization_profiles DROP COLUMN user_id;
ALTER TABLE organization_profiles RENAME COLUMN new_id TO id;
ALTER TABLE organization_profiles RENAME COLUMN new_user_id TO user_id;
ALTER TABLE organization_profiles ADD PRIMARY KEY (id);
ALTER TABLE organization_profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE organization_profiles ADD CONSTRAINT organization_profiles_user_id_key UNIQUE (user_id);
ALTER TABLE organization_profiles ADD CONSTRAINT organization_profiles_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- portfolio_items
ALTER TABLE portfolio_items DROP COLUMN id;
ALTER TABLE portfolio_items DROP COLUMN user_id;
ALTER TABLE portfolio_items RENAME COLUMN new_id TO id;
ALTER TABLE portfolio_items RENAME COLUMN new_user_id TO user_id;
ALTER TABLE portfolio_items ADD PRIMARY KEY (id);
ALTER TABLE portfolio_items ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE portfolio_items ADD CONSTRAINT portfolio_items_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- posts
ALTER TABLE posts DROP COLUMN id;
ALTER TABLE posts DROP COLUMN author_id;
ALTER TABLE posts RENAME COLUMN new_id TO id;
ALTER TABLE posts RENAME COLUMN new_author_id TO author_id;
ALTER TABLE posts ADD PRIMARY KEY (id);
ALTER TABLE posts ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE posts ADD CONSTRAINT posts_author_id_fkey
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE;

-- shortlists
ALTER TABLE shortlists DROP COLUMN id;
ALTER TABLE shortlists DROP COLUMN org_user_id;
ALTER TABLE shortlists RENAME COLUMN new_id TO id;
ALTER TABLE shortlists RENAME COLUMN new_org_user_id TO org_user_id;
ALTER TABLE shortlists ADD PRIMARY KEY (id);
ALTER TABLE shortlists ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE shortlists ADD CONSTRAINT shortlists_org_user_id_fkey
  FOREIGN KEY (org_user_id) REFERENCES users(id) ON DELETE CASCADE;

-- shortlist_members
ALTER TABLE shortlist_members DROP COLUMN id;
ALTER TABLE shortlist_members DROP COLUMN shortlist_id;
ALTER TABLE shortlist_members DROP COLUMN user_id;
ALTER TABLE shortlist_members RENAME COLUMN new_id TO id;
ALTER TABLE shortlist_members RENAME COLUMN new_shortlist_id TO shortlist_id;
ALTER TABLE shortlist_members RENAME COLUMN new_user_id TO user_id;
ALTER TABLE shortlist_members ADD PRIMARY KEY (id);
ALTER TABLE shortlist_members ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE shortlist_members ADD CONSTRAINT shortlist_members_shortlist_id_fkey
  FOREIGN KEY (shortlist_id) REFERENCES shortlists(id) ON DELETE CASCADE;
ALTER TABLE shortlist_members ADD CONSTRAINT shortlist_members_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE shortlist_members ADD CONSTRAINT shortlist_members_shortlist_id_user_id_key
  UNIQUE (shortlist_id, user_id);

-- ============================================================
-- Step 5: Recreate indexes (drop old ones first)
-- ============================================================

DROP INDEX IF EXISTS idx_player_profiles_user_id;
DROP INDEX IF EXISTS idx_creator_profiles_user_id;
DROP INDEX IF EXISTS idx_organization_profiles_user_id;
DROP INDEX IF EXISTS idx_portfolio_items_user_id;
DROP INDEX IF EXISTS idx_posts_author_id;
DROP INDEX IF EXISTS idx_shortlists_org_user_id;
DROP INDEX IF EXISTS idx_shortlist_members_shortlist_id;
DROP INDEX IF EXISTS idx_shortlist_members_user_id;

CREATE INDEX idx_player_profiles_user_id ON player_profiles(user_id);
CREATE INDEX idx_creator_profiles_user_id ON creator_profiles(user_id);
CREATE INDEX idx_organization_profiles_user_id ON organization_profiles(user_id);
CREATE INDEX idx_portfolio_items_user_id ON portfolio_items(user_id);
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_shortlists_org_user_id ON shortlists(org_user_id);
CREATE INDEX idx_shortlist_members_shortlist_id ON shortlist_members(shortlist_id);
CREATE INDEX idx_shortlist_members_user_id ON shortlist_members(user_id);

COMMIT;
