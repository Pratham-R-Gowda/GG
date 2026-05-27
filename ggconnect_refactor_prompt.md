# GGConnect Codebase Refactor — Full Specification Prompt

## Context

You are working on **GGConnect**, a full-stack talent discovery platform for the gaming and esports industry. The application is already built and running. The stack is:

- **Frontend**: Next.js 14+ (App Router), React 18+, TypeScript, Tailwind CSS, NextAuth v5, React Hook Form, Zod, React Hot Toast
- **Backend**: Node.js 18+, Express.js 4+, TypeScript, JWT (jsonwebtoken), bcrypt, express-validator
- **Database**: PostgreSQL on Supabase, accessed via node-postgres (`pg`)
- **Auth**: NextAuth v5 with Credentials provider + Express JWT middleware

The platform supports three user roles — **Player**, **Creator**, and **Organization** — with role-specific profiles, a public content feed, portfolio showcasing, and an organization-driven talent shortlist system.

You are being given a prioritized list of **cuts**, **changes**, and **additions** to make to the existing codebase. Apply all of them unless stated otherwise. Do not rewrite things that are not listed below.

---

## Part 1: REMOVE — Delete these entirely

### 1.1 Viewer Role
Remove the `viewer` role completely from every layer of the application.

- Delete `viewer` from the `role` CHECK constraint in the `users` table. Run a migration.
- Remove all `role === 'viewer'` conditionals from frontend components (Navbar, ProtectedRoute, etc.).
- Remove viewer-specific nav links, redirects, and route guards.
- Update the signup form to offer only three role options: Player, Creator, Organization.
- Delete all property-based tests that test viewer-specific behavior (Properties 29, 30 where they concern viewer access — the role-based access control tests for the three remaining roles should be retained and updated).
- Update the `User` TypeScript interface: `role: 'player' | 'creator' | 'organization'`

**Intent**: Unauthenticated users can already view public content. The Viewer role adds no value and creates unnecessary branching throughout the codebase.

---

### 1.2 Duplicate JWT Authentication Layer
The current setup runs **two separate auth systems**: NextAuth v5 on the frontend and a custom Express JWT middleware on the backend. Remove one.

**Decision**: Keep Express JWT as the single source of truth. Remove NextAuth v5.

- Uninstall `next-auth` and all related packages.
- Delete all NextAuth configuration files (`auth.ts`, `[...nextauth]/route.ts`, etc.).
- Replace NextAuth session handling on the frontend with a simple token stored in an `httpOnly` cookie (set by the Express backend on login).
- The frontend reads auth state from a `GET /api/auth/me` call on load (using the cookie). Cache the result in React context.
- Remove all `useSession`, `getServerSession`, `SessionProvider` usage from the frontend.
- The Express JWT middleware remains unchanged and is the only auth validator.

**If you determine removing NextAuth creates more breakage than it solves** (e.g., the entire frontend session model is deeply coupled), document the coupling points and instead consolidate: make NextAuth's Credentials provider call the Express `/api/auth/login` endpoint, store the returned JWT in the NextAuth session JWT, and pass it as a Bearer token on all API calls. Pick one approach and execute it cleanly — the goal is **one token, one validation path**, not two independent systems.

---

### 1.3 Unstructured Text Blob Fields
Remove these columns from their respective tables. Replace with proper relational structure (see Part 2).

From `player_profiles`: remove `other_games TEXT`, `languages TEXT`, `roles TEXT`
From `creator_profiles`: remove `content_types TEXT`

Do not remove `tournament_history TEXT` yet — it stays as-is for now (it is free-form narrative, not filterable data).

---

### 1.4 ShortlistTable Component
Delete the `ShortlistTable` component entirely. It uses a tabular layout for shortlist members, which is wrong UX for profile cards. Replace with the `ProfileCard` grid layout already used elsewhere in the app (see Part 2.5).

---

## Part 2: CHANGE — Modify existing behavior

### 2.1 Primary Keys: SERIAL → UUID

Migrate all primary keys from `SERIAL INTEGER` to `UUID`.

- Add `CREATE EXTENSION IF NOT EXISTS "pgcrypto";` to your migration.
- Change all `id SERIAL PRIMARY KEY` to `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
- Update all foreign key columns accordingly (e.g., `user_id INTEGER` → `user_id UUID`).
- Update all TypeScript interfaces: `id: number` → `id: string`.
- Update all API route handlers that parse IDs from URL params (remove `parseInt`, use string directly).

Write this as a migration script. Do not drop and recreate tables — use `ALTER TABLE` where possible, or write a careful migration that preserves existing data.

---

### 2.2 Replace Text Blobs with Junction Tables

Create the following new tables:

```sql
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
```

Add indexes:
```sql
CREATE INDEX ON player_games(game);
CREATE INDEX ON player_languages(language);
CREATE INDEX ON player_roles(role_name);
```

Update backend API endpoints:
- `POST /api/profiles/player` and `PUT /api/profiles/player/:userId` must accept `games: string[]`, `languages: string[]`, `roles: string[]` in the request body and write to junction tables inside a transaction.
- `GET /api/profiles/player/:userId` must JOIN with all three junction tables and return `games`, `languages`, `roles` as string arrays.
- Same pattern for `creator_content_types`.

Update frontend forms to use multi-select inputs (checkboxes or a tag-input component) instead of plain text fields for these arrays.

---

### 2.3 Fix follower_counts Storage

In `creator_profiles`, replace:
```sql
follower_counts JSONB
```
With:
```sql
youtube_followers INTEGER DEFAULT 0,
twitch_followers INTEGER DEFAULT 0,
tiktok_followers INTEGER DEFAULT 0
```

Update the `CreatorProfile` TypeScript interface accordingly:
```typescript
youtubeFollowers: number;
twitchFollowers: number;
tiktokFollowers: number;
```

Update all API read/write handlers. Update the creator profile form to have three separate numeric inputs.

---

### 2.4 Talent Search: Add Full-Text Search

The current `GET /api/search/talent` endpoint uses raw WHERE clause filtering. Replace with PostgreSQL full-text search for the text fields, while keeping exact-match filtering for enumerables.

Add a generated tsvector column to `player_profiles`:
```sql
ALTER TABLE player_profiles
  ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(gamer_tag, '') || ' ' || coalesce(about_me, ''))
  ) STORED;

CREATE INDEX ON player_profiles USING GIN(search_vector);
```

Update the search endpoint:
- `game`, `region`, `rank`, `looking_for_team` remain as exact-match WHERE filters (using the junction table for game).
- Add an optional `q` query parameter for free-text search: `WHERE search_vector @@ plainto_tsquery('english', $1)`.
- Filters are AND-combined. If no filters are provided, return all profiles paginated.
- Always return results with `LIMIT 20 OFFSET $n` — enforce pagination.

---

### 2.5 Shortlist Members Display

After deleting `ShortlistTable` (Part 1.4), render shortlist members as a card grid using the existing `ProfileCard` component.

The `GET /api/shortlists/:shortlistId/members` endpoint must be updated to return full profile data alongside each member (not just the user ID), including: `name`, `gamerTag` or `creatorName`, `primaryGame`, `region`, `rank`, `avatarUrl`. Do a JOIN in the query — do not make N+1 API calls from the frontend.

---

### 2.6 Onboarding: Force on First Login

The `OnboardingPage` currently exists as a navigable route. Change it to a **forced flow**.

- Add a boolean column `onboarding_complete BOOLEAN DEFAULT false` to the `users` table.
- After login, if `onboarding_complete` is false, redirect immediately to `/onboarding`. Block all other routes via middleware until it is true.
- On `POST /api/profiles/player` (and creator/organization equivalents), after successful profile creation, set `onboarding_complete = true` on the user record in the same transaction.
- Once `onboarding_complete` is true, the `/onboarding` route should redirect to the dashboard — do not let users revisit it.

---

### 2.7 Feed: Separate Posts and Portfolio Items

The current feed mixes posts and portfolio items in a single query across two tables. This is fragile and pagination is broken by design.

Change the feed to use **two tabs**: "Posts" and "Portfolio". Each tab fetches from its own endpoint independently.

- `GET /api/posts/feed?page=1&limit=20` — existing endpoint, keep as-is but ensure proper keyset or offset pagination.
- `GET /api/portfolio/feed?page=1&limit=20` — new endpoint. Returns portfolio items from all users, ordered by `created_at DESC`, paginated.

On the frontend `FeedPage`, render two tab buttons (Posts / Portfolio) and lazy-load each tab's content only when the tab is active.

Remove any existing combined-feed query logic.

---

### 2.8 API Endpoint: Add GET /api/auth/me

Add this endpoint to the Express backend:

```
GET /api/auth/me
Headers: Authorization: Bearer <token>  (or read from httpOnly cookie)
Response: { user: { id, name, email, role, onboardingComplete } }
```

This is the primary way the frontend determines the current authenticated user. It must be protected by the JWT middleware.

---

## Part 3: ADD — New functionality

### 3.1 Email Verification

Add email verification to the registration flow.

- After `POST /api/auth/signup`, set `email_verified BOOLEAN DEFAULT false` on the user record.
- Generate a secure random token (use `crypto.randomBytes(32).toString('hex')`), store it in a new `email_verification_tokens` table with an expiry of 24 hours:
  ```sql
  CREATE TABLE email_verification_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  ```
- Send a verification email with a link: `https://<domain>/verify-email?token=<token>`. Use Nodemailer with SMTP (configure via environment variables: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).
- Add `GET /api/auth/verify-email?token=<token>` endpoint. On success: set `email_verified = true`, delete the token record, return a redirect to the login page.
- Block login if `email_verified` is false. Return a `403` with message: `"Please verify your email before logging in."` and include a "Resend verification email" option.
- Add `POST /api/auth/resend-verification` endpoint (rate-limited to 3 requests per hour per email).

---

### 3.2 Rate Limiting on Auth and Write Endpoints

Install `express-rate-limit`:
```bash
npm install express-rate-limit
```

Apply the following limits:

```typescript
import rateLimit from 'express-rate-limit';

// Auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { error: 'Too many attempts, please try again later.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);
app.use('/api/auth/resend-verification', rateLimit({ windowMs: 60 * 60 * 1000, max: 3 }));

// Write endpoints (posts, profiles, portfolio)
const writeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: { error: 'Too many requests, slow down.' }
});
app.use('/api/posts', writeLimiter);
app.use('/api/portfolio', writeLimiter);
app.use('/api/profiles', writeLimiter);
```

---

### 3.3 Refresh Token System

Since the 15-minute access token expiry logs users out constantly, implement a proper refresh flow.

- Add a `refresh_tokens` table:
  ```sql
  CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  ```
- On login, generate two tokens:
  - Access token: JWT, 15-minute expiry (unchanged)
  - Refresh token: `crypto.randomBytes(64).toString('hex')`, 30-day expiry, stored in the DB and sent as an `httpOnly` cookie (`Secure`, `SameSite=Strict`)
- Add `POST /api/auth/refresh` endpoint:
  - Reads refresh token from cookie
  - Validates against DB (not expired, not revoked)
  - Issues new access token
  - Optionally rotates the refresh token (recommended)
  - Rate-limited to 20 requests per 15 minutes
- On logout (`POST /api/auth/logout`): delete the refresh token from DB, clear the cookie.
- On the frontend: wrap all API calls in an interceptor. On 401 response, call `/api/auth/refresh` once, retry the original request. If refresh also fails, redirect to login.

---

## Part 4: DO NOT TOUCH

Leave the following exactly as they are:

- The property-based testing framework (`fast-check`, tagging format, `numRuns: 100`) — update existing tests to reflect the removed Viewer role and changed data models, but keep the framework and structure.
- The global Express error handler pattern.
- bcrypt password hashing with 10-12 salt rounds.
- Parameterized SQL queries (never use string concatenation for queries).
- All existing database indexes — add new ones as needed but do not remove existing ones.
- React Hook Form + Zod validation on all frontend forms.
- Toast notification system for success/error feedback.
- Portfolio grid component and portfolio item cards.
- The shortlist creation, member-add, and member-remove API endpoints (only the display component changes).
- Role-based navigation (updated for three roles, not four).
- The `POST /api/posts`, `GET /api/posts/feed`, `GET /api/posts/user/:userId` endpoints.

---

## Deliverable Requirements

For each change above:

1. **Write a migration file** for every schema change. Name them sequentially: `001_remove_viewer_role.sql`, `002_uuid_primary_keys.sql`, etc. Migrations must be safe to run on existing data.
2. **Update TypeScript interfaces** in both frontend and backend to reflect the new schema.
3. **Update all affected API route handlers** with correct query logic.
4. **Update affected frontend components and pages** to use new data shapes and endpoints.
5. **Update or delete property-based tests** that are invalidated by the changes. Do not leave failing tests in place.
6. **Add environment variable entries** to `.env.example` for anything new (SMTP config, etc.).

Do not generate placeholder comments like `// TODO: implement this`. Either implement it fully or explicitly state what is out of scope and why.

---

## Migration Safety Rules

- Never use `DROP TABLE` or `DROP COLUMN` without first checking for dependent views, indexes, or foreign keys.
- All multi-step data changes must be wrapped in a transaction.
- Where a column is being replaced (e.g., `follower_counts JSONB` → three INT columns), write the migration to: (1) add the new columns, (2) migrate existing data, (3) drop the old column. Do not skip step 2.
- Test migrations on a copy of the schema before applying. If running on Supabase, use the Supabase SQL editor and verify each migration in a staging project first.
