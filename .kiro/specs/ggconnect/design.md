# GGConnect Design Document

## Overview

GGConnect is a full-stack web application built as a talent discovery platform for the gaming and esports industry. The architecture follows a client-server model with a React-based frontend (Next.js), a separate Express.js REST API backend, PostgreSQL database hosted on Supabase, and NextAuth v5 for authentication.

The application supports four distinct user roles (Player, Creator, Organization, Viewer) with role-specific features and permissions. The platform emphasizes professional profiles, portfolio showcasing, content posting, and organization-driven talent discovery.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────┐
│         Next.js Frontend (SPA)          │
│    React + TypeScript + Tailwind CSS    │
│         NextAuth v5 Client              │
└──────────────┬──────────────────────────┘
               │ REST API (HTTP/HTTPS)
               │ JWT Authentication
┌──────────────▼──────────────────────────┐
│       Express.js Backend Server         │
│      Node.js + TypeScript               │
│      JWT Middleware                     │
│      REST API Endpoints                 │
└──────────────┬──────────────────────────┘
               │ SQL Queries
┌──────────────▼──────────────────────────┐
│    PostgreSQL Database (Supabase)       │
│    - Users & Profiles                   │
│    - Posts & Portfolio Items            │
│    - Shortlists & Relationships         │
└─────────────────────────────────────────┘
```

### Technology Stack

**Frontend:**

- Next.js 14+ (App Router)
- React 18+ with TypeScript
- Tailwind CSS for styling
- NextAuth v5 for authentication client
- Axios or Fetch API for HTTP requests
- React Hook Form for form management
- Zod for client-side validation
- React Hot Toast for notifications

**Backend:**

- Node.js 18+
- Express.js 4+
- TypeScript
- JWT (jsonwebtoken) for token generation
- bcrypt for password hashing
- express-validator for request validation
- CORS middleware
- dotenv for environment configuration

**Database:**

- PostgreSQL 14+ (hosted on Supabase)
- node-postgres (pg) for database connection
- Database migrations using raw SQL or a migration tool

**Authentication:**

- NextAuth v5 (Auth.js) with Credentials provider
- JWT session strategy
- Custom backend integration for user validation

## Components and Interfaces

### Frontend Components

#### Layout Components

- `Navbar`: Top navigation with role-based links
- `Layout`: Wrapper component with navbar and main content area
- `ProtectedRoute`: HOC for route protection based on authentication and role

#### Page Components

- `LandingPage`: Hero section with role-based signup CTAs
- `SignupPage`: Registration form with role selection
- `LoginPage`: Authentication form
- `FeedPage`: Mixed feed of posts and portfolio items
- `PlayerProfilePage`: Player profile display and edit
- `CreatorProfilePage`: Creator profile display and edit
- `OrganizationProfilePage`: Organization profile display and edit
- `TalentSearchPage`: Search and filter interface for organizations
- `CreatePostPage`: Post creation form (role-dependent)
- `ShortlistsPage`: Shortlist management for organizations
- `OnboardingPage`: Role-specific profile creation wizard

#### Shared Components

- `ProfileCard`: Reusable card for displaying user summaries
- `PortfolioGrid`: Grid layout for portfolio items
- `PortfolioItem`: Individual portfolio item card
- `PostCard`: Card component for feed posts
- `SearchFilters`: Filter panel for talent search
- `ShortlistTable`: Table view of shortlist members
- `Button`: Styled button component
- `Input`: Styled input component with validation
- `Select`: Styled select dropdown
- `Toast`: Notification component
- `Modal`: Reusable modal dialog

### Backend API Endpoints

#### Authentication Endpoints

```
POST /api/auth/signup
  Body: { name, email, password, role }
  Response: { user, token }

POST /api/auth/login
  Body: { email, password }
  Response: { user, token }

GET /api/auth/me
  Headers: Authorization: Bearer <token>
  Response: { user }
```

#### Profile Endpoints

```
POST /api/profiles/player
  Headers: Authorization: Bearer <token>
  Body: { gamerTag, region, primaryGame, ... }
  Response: { profile }

GET /api/profiles/player/:userId
  Response: { profile }

PUT /api/profiles/player/:userId
  Headers: Authorization: Bearer <token>
  Body: { gamerTag, region, ... }
  Response: { profile }

POST /api/profiles/creator
POST /api/profiles/organization
GET /api/profiles/creator/:userId
GET /api/profiles/organization/:userId
PUT /api/profiles/creator/:userId
PUT /api/profiles/organization/:userId
```

#### Portfolio Endpoints

```
POST /api/portfolio
  Headers: Authorization: Bearer <token>
  Body: { type, title, description, mediaUrl, game }
  Response: { portfolioItem }

GET /api/portfolio/user/:userId
  Response: { portfolioItems[] }

PUT /api/portfolio/:itemId
  Headers: Authorization: Bearer <token>
  Body: { title, description, ... }
  Response: { portfolioItem }

DELETE /api/portfolio/:itemId
  Headers: Authorization: Bearer <token>
  Response: { success: true }
```

#### Post Endpoints

```
POST /api/posts
  Headers: Authorization: Bearer <token>
  Body: { type, title, body, mediaUrl, targetRole, game, region }
  Response: { post }

GET /api/posts/feed
  Query: ?page=1&limit=20
  Response: { posts[], totalPages }

GET /api/posts/user/:userId
  Response: { posts[] }

PUT /api/posts/:postId
DELETE /api/posts/:postId
```

#### Search Endpoints

```
GET /api/search/talent
  Headers: Authorization: Bearer <token>
  Query: ?roleType=player&game=valorant&region=EU&rank=immortal&lookingForTeam=true
  Response: { results[] }
```

#### Shortlist Endpoints

```
POST /api/shortlists
  Headers: Authorization: Bearer <token>
  Body: { name }
  Response: { shortlist }

GET /api/shortlists
  Headers: Authorization: Bearer <token>
  Response: { shortlists[] }

POST /api/shortlists/:shortlistId/members
  Headers: Authorization: Bearer <token>
  Body: { userId }
  Response: { member }

GET /api/shortlists/:shortlistId/members
DELETE /api/shortlists/:shortlistId/members/:userId
DELETE /api/shortlists/:shortlistId
```

## Data Models

### Database Schema

```sql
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

-- Indexes for performance
CREATE INDEX idx_player_profiles_user_id ON player_profiles(user_id);
CREATE INDEX idx_creator_profiles_user_id ON creator_profiles(user_id);
CREATE INDEX idx_organization_profiles_user_id ON organization_profiles(user_id);
CREATE INDEX idx_portfolio_items_user_id ON portfolio_items(user_id);
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_shortlists_org_user_id ON shortlists(org_user_id);
CREATE INDEX idx_shortlist_members_shortlist_id ON shortlist_members(shortlist_id);
CREATE INDEX idx_shortlist_members_user_id ON shortlist_members(user_id);
```

### TypeScript Interfaces

```typescript
// User types
interface User {
  id: number;
  name: string;
  email: string;
  role: "player" | "creator" | "organization" | "viewer";
  createdAt: Date;
  updatedAt: Date;
}

interface PlayerProfile {
  id: number;
  userId: number;
  gamerTag: string;
  region?: string;
  primaryGame?: string;
  otherGames?: string;
  roles?: string;
  rank?: string;
  languages?: string;
  tournamentHistory?: string;
  aboutMe?: string;
  lookingForTeam: boolean;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface CreatorProfile {
  id: number;
  userId: number;
  creatorName: string;
  primaryGame?: string;
  contentTypes?: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  tiktokUrl?: string;
  followerCounts?: {
    youtube?: number;
    twitch?: number;
    tiktok?: number;
  };
  aboutMe?: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface OrganizationProfile {
  id: number;
  userId: number;
  orgName: string;
  logoUrl?: string;
  region?: string;
  games?: string;
  description?: string;
  websiteUrl?: string;
  contactEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface PortfolioItem {
  id: number;
  userId: number;
  type: "video" | "image";
  title: string;
  description?: string;
  mediaUrl: string;
  game?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Post {
  id: number;
  authorId: number;
  type: "update" | "recruitment";
  title: string;
  body: string;
  mediaUrl?: string;
  targetRole?: string;
  game?: string;
  region?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Shortlist {
  id: number;
  orgUserId: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ShortlistMember {
  id: number;
  shortlistId: number;
  userId: number;
  addedAt: Date;
}
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: User registration creates accounts with correct roles

_For any_ valid user registration data (name, email, password, role), submitting the signup form should create a new user account with the specified role and redirect to the appropriate role-specific onboarding page.
**Validates: Requirements 1.3**

### Property 2: Password confirmation validation

_For any_ password and confirmation password pair, the system should only accept the registration if both values match exactly.
**Validates: Requirements 1.4**

### Property 3: Duplicate email prevention

_For any_ existing user email, attempting to register a new account with that email should be rejected and return an error message.
**Validates: Requirements 1.5**

### Property 4: Valid credentials authenticate successfully

_For any_ registered user with valid credentials, submitting correct email and password should authenticate the user and return a valid JWT token.
**Validates: Requirements 2.1**

### Property 5: Invalid credentials are rejected

_For any_ invalid credential combination (wrong email, wrong password, or non-existent user), the authentication attempt should be rejected with an error message.
**Validates: Requirements 2.2**

### Property 6: Role-based authentication redirection

_For any_ authenticated user, successful login should redirect them to the dashboard appropriate for their role (Player, Creator, Organization, or Viewer).
**Validates: Requirements 2.3**

### Property 7: Profile creation persists data correctly

_For any_ valid profile data (Player, Creator, or Organization), submitting the profile creation form should create a database record with all provided fields correctly stored.
**Validates: Requirements 3.2, 4.2, 5.2**

### Property 8: Profile ownership controls visibility of edit features

_For any_ profile page, the edit button and modification controls should be visible only to the profile owner, and hidden from all other users.
**Validates: Requirements 3.3, 3.5, 4.4, 5.3, 6.4, 8.5**

### Property 9: Profile updates persist immediately (round-trip)

_For any_ profile update (Player, Creator, or Organization), modifying profile fields and saving should result in those exact changes being retrievable from the database on subsequent queries.
**Validates: Requirements 3.4, 4.5, 5.4**

### Property 10: URL validation for media and social links

_For any_ URL input field (social media links, media URLs, website URLs), the system should validate that the input follows proper URL format before accepting the submission.
**Validates: Requirements 4.3, 6.2, 7.3**

### Property 11: Organization profiles display associated recruitment posts

_For any_ organization profile with recruitment posts, viewing the profile should display all recruitment posts created by that organization.
**Validates: Requirements 5.5**

### Property 12: Portfolio item creation requires all mandatory fields

_For any_ portfolio item submission, the system should reject submissions missing required fields (type, title, media URL) and accept submissions with all required fields present.
**Validates: Requirements 6.1**

### Property 13: Portfolio items display in grid with required information

_For any_ profile with portfolio items, the portfolio grid should display all items with their thumbnails and titles visible.
**Validates: Requirements 6.3**

### Property 14: Portfolio item deletion removes from database

_For any_ portfolio item, deleting it should immediately remove the record from the database and the item should no longer appear in subsequent queries.
**Validates: Requirements 6.5**

### Property 15: Post creation requires mandatory fields

_For any_ post submission (update or recruitment), the system should reject submissions missing required fields (title, body for updates; title, body, game, target role, region for recruitment) and accept complete submissions.
**Validates: Requirements 7.1, 8.1**

### Property 16: Post creation sets correct type and author

_For any_ post created by a Player or Creator, the post record should have type "update" and author_id set to the authenticated user. For any recruitment post created by an Organization, the type should be "recruitment".
**Validates: Requirements 7.2, 8.2**

### Property 17: New posts appear in feed immediately

_For any_ newly created post or portfolio item, it should appear in the public feed on the next feed query, ordered by creation timestamp.
**Validates: Requirements 7.4, 11.5**

### Property 18: Feed displays complete post information

_For any_ post in the feed, the rendered output should include author information, timestamp, text content, and media thumbnail if a media URL is present.
**Validates: Requirements 7.5, 11.2**

### Property 19: Recruitment posts appear in multiple locations

_For any_ recruitment post created by an Organization, it should appear both in the public feed and on the organization's profile page.
**Validates: Requirements 8.3**

### Property 20: Talent search filters return matching profiles

_For any_ combination of search filters (role type, game, region, rank, looking for team status), the search results should include only profiles that match all applied filter criteria.
**Validates: Requirements 9.2**

### Property 21: Search results include required profile information

_For any_ search result, the displayed card should include name/gamer tag, main game, rank, region, and short summary.
**Validates: Requirements 9.3**

### Property 22: Shortlist creation requires a name

_For any_ shortlist creation attempt, the system should reject submissions without a name and accept submissions with a valid name.
**Validates: Requirements 10.1**

### Property 23: Adding users to shortlists creates correct associations

_For any_ valid shortlist and user (Player or Creator), adding the user to the shortlist should create a ShortlistMember record linking them, and the user should appear in the shortlist on subsequent queries.
**Validates: Requirements 10.2**

### Property 24: Shortlist displays all members with information

_For any_ shortlist with members, viewing the shortlist should display all associated users with their key stats and profile links.
**Validates: Requirements 10.3**

### Property 25: Removing shortlist members deletes association

_For any_ shortlist member, removing them from the shortlist should delete the ShortlistMember record and the user should no longer appear in the shortlist.
**Validates: Requirements 10.4**

### Property 26: Deleting shortlists cascades to members

_For any_ shortlist with members, deleting the shortlist should remove both the Shortlist record and all associated ShortlistMember records from the database.
**Validates: Requirements 10.5**

### Property 27: Feed content is ordered by creation date

_For any_ set of posts and portfolio items in the feed, they should be displayed in descending order by creation timestamp (newest first).
**Validates: Requirements 11.1**

### Property 28: Feed item clicks navigate to correct destinations

_For any_ feed item, clicking on it should navigate to either the full post page or the author's profile page depending on the item type.
**Validates: Requirements 11.4**

### Property 29: Viewers can access public content

_For any_ public profile, post, or feed content, a Viewer should be able to view it without authentication errors or permission denials.
**Validates: Requirements 12.1, 12.4**

### Property 30: Role-based access control prevents unauthorized actions

_For any_ user attempting an action they don't have permission for (e.g., Viewer creating posts, non-owner editing profiles, non-Organization accessing talent search), the system should prevent the action and display a permission denied message.
**Validates: Requirements 12.2, 12.3, 12.5, 16.4**

### Property 31: Navigation displays role-appropriate links

_For any_ authenticated user, the navigation bar should display links appropriate to their role and hide links to features they cannot access.
**Validates: Requirements 13.1**

### Property 32: SPA navigation occurs without page reload

_For any_ navigation link click within the application, the navigation should occur without triggering a full page reload (maintaining SPA behavior).
**Validates: Requirements 13.5**

### Property 33: Server errors return user-friendly messages

_For any_ server error (500, database error, etc.), the response should contain a user-friendly error message without exposing technical implementation details like stack traces or database queries.
**Validates: Requirements 15.1**

### Property 34: Network failures trigger error notifications

_For any_ failed network request, the system should display a toast notification informing the user of the failure.
**Validates: Requirements 15.2**

### Property 35: Form validation displays inline errors

_For any_ form submission with validation errors, the system should display error messages inline next to the relevant form fields.
**Validates: Requirements 15.3**

### Property 36: Successful actions trigger success notifications

_For any_ successfully completed action (profile update, post creation, etc.), the system should display a success toast notification.
**Validates: Requirements 15.4**

### Property 37: Expired tokens redirect to login

_For any_ authenticated request with an expired or invalid JWT token, the system should redirect the user to the login page.
**Validates: Requirements 15.5, 16.3**

### Property 38: Unauthenticated access to protected routes redirects to login

_For any_ protected route, attempting to access it without authentication should redirect the user to the login page.
**Validates: Requirements 16.1**

### Property 39: JWT validation occurs in API middleware

_For any_ API endpoint request, the authentication middleware should validate the JWT token before allowing the request to proceed to the route handler.
**Validates: Requirements 2.4, 16.2, 16.5**

## Error Handling

### Frontend Error Handling

**Network Errors:**

- Implement axios interceptors or fetch wrappers to catch network failures
- Display toast notifications for failed requests
- Provide retry mechanisms for transient failures
- Show offline indicators when network is unavailable

**Validation Errors:**

- Use Zod schemas for client-side validation
- Display inline error messages using React Hook Form
- Prevent form submission until validation passes
- Provide clear, actionable error messages

**Authentication Errors:**

- Catch 401 responses and redirect to login
- Clear local storage/session on authentication failure
- Implement token refresh logic if using refresh tokens
- Show session expired messages

**Component Error Boundaries:**

- Wrap major sections in React Error Boundaries
- Display fallback UI when components crash
- Log errors to console in development
- Optionally send errors to monitoring service in production

### Backend Error Handling

**Request Validation:**

- Use express-validator for input validation
- Return 400 Bad Request with detailed validation errors
- Sanitize inputs to prevent injection attacks
- Validate request body, params, and query strings

**Authentication/Authorization Errors:**

- Return 401 Unauthorized for missing/invalid tokens
- Return 403 Forbidden for insufficient permissions
- Include clear error messages in response
- Log authentication failures for security monitoring

**Database Errors:**

- Catch database connection errors
- Handle constraint violations (unique, foreign key)
- Return 500 Internal Server Error for unexpected database issues
- Log detailed errors server-side, return generic messages to client

**Global Error Handler:**

```typescript
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);

  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.message, details: err.details });
  }

  if (err instanceof AuthenticationError) {
    return res.status(401).json({ error: "Authentication required" });
  }

  if (err instanceof AuthorizationError) {
    return res.status(403).json({ error: "Insufficient permissions" });
  }

  // Default to 500 for unexpected errors
  res.status(500).json({ error: "An unexpected error occurred" });
});
```

## Testing Strategy

### Unit Testing

**Frontend Unit Tests:**

- Test individual React components in isolation using React Testing Library
- Test custom hooks with @testing-library/react-hooks
- Test utility functions and validation logic
- Test form validation schemas (Zod)
- Mock API calls using MSW (Mock Service Worker)
- Focus on component behavior, not implementation details

**Backend Unit Tests:**

- Test individual route handlers with mocked dependencies
- Test middleware functions (authentication, validation)
- Test database query functions with mocked database
- Test utility functions (password hashing, token generation)
- Use Jest or Mocha as test runner
- Aim for high coverage of business logic

**Example Unit Tests:**

- Test that signup form validates email format
- Test that password hashing function produces different hashes for same input
- Test that JWT token generation includes correct payload
- Test that profile card component renders all required fields
- Test that search filters construct correct query parameters

### Property-Based Testing

**Property-Based Testing Framework:**

- Use **fast-check** for JavaScript/TypeScript property-based testing
- Configure each property test to run minimum 100 iterations
- Tag each property test with a comment referencing the design document property

**Property Test Implementation:**

- Each correctness property from this design document should be implemented as a property-based test
- Use smart generators that constrain inputs to valid ranges
- Avoid mocking when possible to test real behavior
- Property tests should validate universal truths across all valid inputs

**Tagging Format:**
Each property-based test MUST include a comment in this exact format:

```typescript
/**
 * Feature: ggconnect, Property 1: User registration creates accounts with correct roles
 * Validates: Requirements 1.3
 */
```

**Example Property Tests:**

```typescript
/**
 * Feature: ggconnect, Property 3: Duplicate email prevention
 * Validates: Requirements 1.5
 */
test("duplicate email registration is rejected", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        email: fc.emailAddress(),
        password: fc.string({ minLength: 8, maxLength: 50 }),
        role: fc.constantFrom("player", "creator", "organization", "viewer"),
      }),
      async (userData) => {
        // Create first user
        await createUser(userData);

        // Attempt to create duplicate
        const result = await createUser(userData);

        // Should be rejected
        expect(result.success).toBe(false);
        expect(result.error).toContain("email");
      }
    ),
    { numRuns: 100 }
  );
});

/**
 * Feature: ggconnect, Property 9: Profile updates persist immediately (round-trip)
 * Validates: Requirements 3.4, 4.5, 5.4
 */
test("profile updates round-trip correctly", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.record({
        gamerTag: fc.string({ minLength: 1, maxLength: 50 }),
        region: fc.constantFrom("NA", "EU", "Asia", "OCE"),
        primaryGame: fc.string({ minLength: 1, maxLength: 100 }),
        rank: fc.string({ minLength: 1, maxLength: 50 }),
      }),
      async (profileData) => {
        const user = await createTestUser("player");

        // Update profile
        await updatePlayerProfile(user.id, profileData);

        // Retrieve profile
        const retrieved = await getPlayerProfile(user.id);

        // Should match
        expect(retrieved.gamerTag).toBe(profileData.gamerTag);
        expect(retrieved.region).toBe(profileData.region);
        expect(retrieved.primaryGame).toBe(profileData.primaryGame);
        expect(retrieved.rank).toBe(profileData.rank);
      }
    ),
    { numRuns: 100 }
  );
});

/**
 * Feature: ggconnect, Property 20: Talent search filters return matching profiles
 * Validates: Requirements 9.2
 */
test("search filters return only matching profiles", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.record({
        game: fc.string({ minLength: 1, maxLength: 50 }),
        region: fc.constantFrom("NA", "EU", "Asia", "OCE"),
        rank: fc.string({ minLength: 1, maxLength: 50 }),
      }),
      async (filters) => {
        // Seed database with random profiles
        await seedRandomProfiles(20);

        // Search with filters
        const results = await searchTalent(filters);

        // All results should match filters
        results.forEach((profile) => {
          expect(profile.primaryGame).toBe(filters.game);
          expect(profile.region).toBe(filters.region);
          expect(profile.rank).toBe(filters.rank);
        });
      }
    ),
    { numRuns: 100 }
  );
});
```

### Integration Testing

**API Integration Tests:**

- Test complete API workflows (signup → login → create profile → create post)
- Test authentication flow end-to-end
- Test database operations with real test database
- Use supertest for HTTP request testing
- Clean up test data after each test

**Frontend Integration Tests:**

- Test user flows across multiple pages
- Test form submission and API integration
- Test authentication state management
- Test routing and navigation
- Use Playwright or Cypress for E2E tests (optional for v1)

### Test Data Management

**Test Database:**

- Use separate test database instance
- Reset database state before each test suite
- Use transactions and rollback for test isolation
- Seed minimal required data for tests

**Generators for Property Tests:**

- Create smart generators for User, Profile, Post, Portfolio data
- Constrain generators to valid input ranges
- Generate edge cases (empty strings, max lengths, special characters)
- Reuse generators across multiple property tests

**Seed Script for Development:**

- Create realistic sample data for manual testing
- Include users of all role types
- Include varied profiles, posts, and portfolio items
- Make seed script idempotent (can run multiple times)

## Security Considerations

### Authentication Security

- Store passwords using bcrypt with appropriate salt rounds (10-12)
- Use secure JWT secret stored in environment variables
- Set appropriate JWT expiration times (15 minutes for access tokens)
- Implement HTTPS in production
- Use httpOnly cookies for token storage (alternative to localStorage)
- Implement rate limiting on authentication endpoints

### Authorization

- Validate user roles on every protected endpoint
- Check resource ownership before allowing modifications
- Use middleware for consistent authorization checks
- Never trust client-side role information

### Input Validation

- Validate and sanitize all user inputs
- Use parameterized queries to prevent SQL injection
- Validate URL formats before storing
- Limit file upload sizes and types (if implementing file uploads later)
- Implement CORS with specific allowed origins

### Data Privacy

- Don't expose password hashes in API responses
- Filter sensitive data from error messages
- Implement proper access controls for profile visibility
- Log security events (failed logins, authorization failures)

## Deployment Considerations

### Environment Configuration

**Required Environment Variables:**

```
# Database
DATABASE_URL=postgresql://user:password@host:port/database

# Authentication
JWT_SECRET=your-secret-key
JWT_EXPIRATION=15m

# Server
PORT=3000
NODE_ENV=production

# Frontend
NEXT_PUBLIC_API_URL=https://api.ggconnect.com
```

### Database Migrations

- Create migration scripts for schema changes
- Version control all migrations
- Test migrations on staging before production
- Implement rollback procedures

### Hosting Recommendations

**Frontend:**

- Deploy Next.js to Vercel (optimal) or Netlify
- Configure environment variables in hosting platform
- Set up custom domain

**Backend:**

- Deploy Express API to Railway, Render, or Heroku
- Configure environment variables
- Set up health check endpoint
- Enable CORS for frontend domain

**Database:**

- Use Supabase PostgreSQL (as specified)
- Configure connection pooling
- Set up automated backups
- Monitor query performance

### Monitoring and Logging

- Implement structured logging (Winston or Pino)
- Log errors with context (user ID, request ID)
- Monitor API response times
- Set up alerts for critical errors
- Track authentication failures

## Future Extensibility

The architecture is designed to support future enhancements:

### Planned Extensions

**Enhanced Stats Integration:**

- Add game-specific stat tracking
- Integrate with game APIs (Riot, Steam, etc.)
- Display detailed performance metrics

**Real-Time Features:**

- Implement WebSocket for live chat
- Add real-time notifications
- Enable live tryout scheduling

**Advanced Search:**

- Implement full-text search with Elasticsearch
- Add recommendation algorithms
- Enable saved searches and alerts

**Media Management:**

- Implement direct file uploads (images, videos)
- Add video processing and thumbnails
- Integrate with CDN for media delivery

**Social Features:**

- Add following/followers system
- Implement direct messaging
- Enable team/squad creation

### Architecture Extensibility

**Microservices Migration:**

- Current monolithic API can be split into services
- Separate auth, profiles, posts, search into independent services
- Use API gateway for routing

**Caching Layer:**

- Add Redis for session storage
- Cache frequently accessed profiles
- Implement feed caching

**Message Queue:**

- Add RabbitMQ or Redis for async tasks
- Process notifications asynchronously
- Handle email sending in background

**API Versioning:**

- Implement versioned API endpoints (/api/v1/, /api/v2/)
- Maintain backward compatibility
- Document breaking changes

This design provides a solid foundation for GGConnect v1 while maintaining flexibility for future growth and feature additions.
