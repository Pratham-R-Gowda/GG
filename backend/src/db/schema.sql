-- GGConnect Database Schema Migration Script
-- This script creates all tables and indexes for the GGConnect platform

-- Drop tables if they exist (for clean migrations)
DROP TABLE IF EXISTS shortlist_members CASCADE;
DROP TABLE IF EXISTS shortlists CASCADE;
DROP TABLE IF EXISTS posts CASCADE;
DROP TABLE IF EXISTS portfolio_items CASCADE;
DROP TABLE IF EXISTS organization_profiles CASCADE;
DROP TABLE IF EXISTS creator_profiles CASCADE;
DROP TABLE IF EXISTS player_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('player', 'creator', 'organization', 'viewer')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Player profiles
CREATE TABLE player_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gamer_tag VARCHAR(100) NOT NULL,
  region VARCHAR(50),
  primary_game VARCHAR(100),
  other_games TEXT,
  roles TEXT,
  rank VARCHAR(100),
  languages TEXT,
  tournament_history TEXT,
  about_me TEXT,
  looking_for_team BOOLEAN DEFAULT false,
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Creator profiles
CREATE TABLE creator_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creator_name VARCHAR(100) NOT NULL,
  primary_game VARCHAR(100),
  content_types TEXT,
  youtube_url TEXT,
  twitch_url TEXT,
  tiktok_url TEXT,
  follower_counts JSONB,
  about_me TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Organization profiles
CREATE TABLE organization_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_name VARCHAR(255) NOT NULL,
  logo_url TEXT,
  region VARCHAR(50),
  games TEXT,
  description TEXT,
  website_url TEXT,
  contact_email VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Portfolio items
CREATE TABLE portfolio_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('video', 'image')),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  media_url TEXT NOT NULL,
  game VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Posts
CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('update', 'recruitment')),
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  media_url TEXT,
  target_role VARCHAR(50),
  game VARCHAR(100),
  region VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shortlists
CREATE TABLE shortlists (
  id SERIAL PRIMARY KEY,
  org_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shortlist members
CREATE TABLE shortlist_members (
  id SERIAL PRIMARY KEY,
  shortlist_id INTEGER NOT NULL REFERENCES shortlists(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(shortlist_id, user_id)
);

-- Indexes for performance optimization
CREATE INDEX idx_player_profiles_user_id ON player_profiles(user_id);
CREATE INDEX idx_creator_profiles_user_id ON creator_profiles(user_id);
CREATE INDEX idx_organization_profiles_user_id ON organization_profiles(user_id);
CREATE INDEX idx_portfolio_items_user_id ON portfolio_items(user_id);
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_shortlists_org_user_id ON shortlists(org_user_id);
CREATE INDEX idx_shortlist_members_shortlist_id ON shortlist_members(shortlist_id);
CREATE INDEX idx_shortlist_members_user_id ON shortlist_members(user_id);

-- Additional indexes for search and filtering
CREATE INDEX idx_player_profiles_primary_game ON player_profiles(primary_game);
CREATE INDEX idx_player_profiles_region ON player_profiles(region);
CREATE INDEX idx_player_profiles_looking_for_team ON player_profiles(looking_for_team);
CREATE INDEX idx_creator_profiles_primary_game ON creator_profiles(primary_game);
CREATE INDEX idx_posts_type ON posts(type);
CREATE INDEX idx_posts_game ON posts(game);
