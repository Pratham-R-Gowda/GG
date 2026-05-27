-- Migration 006: Add onboarding_complete flag to users table

BEGIN;

ALTER TABLE users ADD COLUMN onboarding_complete BOOLEAN DEFAULT false;

COMMIT;
