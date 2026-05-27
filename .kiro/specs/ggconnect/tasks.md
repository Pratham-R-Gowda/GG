# GGConnect Implementation Plan

## Task List

- [x] 1. Initialize project structure and dependencies

  - Create separate directories for frontend (Next.js) and backend (Express)
  - Initialize package.json for both projects with TypeScript
  - Install core dependencies: Next.js, React, Tailwind CSS for frontend; Express, pg, bcrypt, jsonwebtoken for backend
  - Set up TypeScript configuration for both projects
  - Create .env.example files with required environment variables
  - _Requirements: All_

- [x] 2. Set up database schema and connection

  - Create Supabase project and obtain connection credentials
  - Write SQL migration script for all tables (users, player_profiles, creator_profiles, organization_profiles, portfolio_items, posts, shortlists, shortlist_members)
  - Create database indexes for performance optimization
  - Implement database connection module in backend with connection pooling
  - Test database connection and run migrations
  - _Requirements: All data-related requirements_

- [x] 3. Implement authentication backend

  - [x] 3.1 Create user registration endpoint

    - Implement POST /api/auth/signup endpoint
    - Add password hashing with bcrypt
    - Validate email uniqueness and required fields
    - Return user object and JWT token on success
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 3.2 Write property test for user registration

    - **Property 1: User registration creates accounts with correct roles**
    - **Property 2: Password confirmation validation**
    - **Property 3: Duplicate email prevention**
    - **Validates: Requirements 1.3, 1.4, 1.5**

  - [x] 3.3 Create user login endpoint

    - Implement POST /api/auth/login endpoint
    - Validate credentials against database
    - Generate and return JWT token on successful authentication
    - Return appropriate error messages for invalid credentials
    - _Requirements: 2.1, 2.2_

  - [x] 3.4 Write property test for authentication

    - **Property 4: Valid credentials authenticate successfully**
    - **Property 5: Invalid credentials are rejected**
    - **Validates: Requirements 2.1, 2.2**

  - [x] 3.5 Create JWT authentication middleware

    - Implement middleware to validate JWT tokens
    - Extract user information from token
    - Attach user to request object
    - Return 401 for invalid/missing tokens
    - _Requirements: 2.4, 16.2, 16.5_

  - [x] 3.6 Write property test for JWT middleware

    - **Property 39: JWT validation occurs in API middleware**
    - **Validates: Requirements 2.4, 16.2, 16.5**

  - [x] 3.7 Create GET /api/auth/me endpoint

    - Return current user information based on JWT token
    - Use authentication middleware
    - _Requirements: 2.3_

- [-] 4. Implement profile management backend

  - [x] 4.1 Create player profile endpoints

    - Implement POST /api/profiles/player for profile creation
    - Implement GET /api/profiles/player/:userId for profile retrieval
    - Implement PUT /api/profiles/player/:userId for profile updates
    - Validate required fields (gamerTag, etc.)
    - Check ownership before allowing updates
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 4.2 Write property tests for player profiles

    - **Property 7: Profile creation persists data correctly**
    - **Property 8: Profile ownership controls visibility of edit features**
    - **Property 9: Profile updates persist immediately (round-trip)**
    - **Validates: Requirements 3.2, 3.3, 3.4, 3.5, 4.2, 5.2**

  - [x] 4.3 Create creator profile endpoints

    - Implement POST /api/profiles/creator
    - Implement GET /api/profiles/creator/:userId
    - Implement PUT /api/profiles/creator/:userId
    - Validate URL formats for social media links
    - Check ownership before allowing updates
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 4.4 Write property test for URL validation

    - **Property 10: URL validation for media and social links**
    - **Validates: Requirements 4.3, 6.2, 7.3**

  - [x] 4.5 Create organization profile endpoints

    - Implement POST /api/profiles/organization
    - Implement GET /api/profiles/organization/:userId
    - Implement PUT /api/profiles/organization/:userId
    - Validate required fields and URL formats
    - Check ownership before allowing updates
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 5. Implement portfolio management backend

  - [x] 5.1 Create portfolio item endpoints

    - Implement POST /api/portfolio for creating portfolio items
    - Implement GET /api/portfolio/user/:userId for retrieving user's portfolio
    - Implement PUT /api/portfolio/:itemId for updating items
    - Implement DELETE /api/portfolio/:itemId for deleting items
    - Validate required fields and media URL format
    - Check ownership before allowing modifications
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 5.2 Write property tests for portfolio management

    - **Property 12: Portfolio item creation requires all mandatory fields**
    - **Property 13: Portfolio items display in grid with required information**
    - **Property 14: Portfolio item deletion removes from database**
    - **Validates: Requirements 6.1, 6.3, 6.5**

- [-] 6. Implement posts and feed backend

  - [x] 6.1 Create post endpoints

    - Implement POST /api/posts for creating posts (update and recruitment types)
    - Implement GET /api/posts/feed for retrieving feed with pagination
    - Implement GET /api/posts/user/:userId for user-specific posts
    - Implement PUT /api/posts/:postId for updating posts
    - Implement DELETE /api/posts/:postId for deleting posts
    - Validate required fields based on post type
    - Check ownership and role permissions
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 11.1, 11.2, 11.4, 11.5_

  - [x] 6.2 Write property tests for posts

    - **Property 15: Post creation requires mandatory fields**
    - **Property 16: Post creation sets correct type and author**
    - **Property 17: New posts appear in feed immediately**
    - **Property 18: Feed displays complete post information**
    - **Property 19: Recruitment posts appear in multiple locations**
    - **Property 27: Feed content is ordered by creation date**
    - **Validates: Requirements 7.1, 7.2, 7.4, 7.5, 8.1, 8.2, 8.3, 11.1, 11.2, 11.5**

- [ ] 7. Implement talent search backend

  - [x] 7.1 Create talent search endpoint

    - Implement GET /api/search/talent with query parameters
    - Build dynamic SQL queries based on filters (roleType, game, region, rank, lookingForTeam)
    - Return matching player and creator profiles
    - Include required profile information in results
    - Restrict access to organization role only
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 7.2 Write property tests for talent search

    - **Property 20: Talent search filters return matching profiles**
    - **Property 21: Search results include required profile information**
    - **Validates: Requirements 9.2, 9.3**

- [ ] 8. Implement shortlist management backend

  - [x] 8.1 Create shortlist endpoints

    - Implement POST /api/shortlists for creating shortlists
    - Implement GET /api/shortlists for retrieving organization's shortlists
    - Implement DELETE /api/shortlists/:shortlistId for deleting shortlists
    - Implement POST /api/shortlists/:shortlistId/members for adding members
    - Implement GET /api/shortlists/:shortlistId/members for retrieving members
    - Implement DELETE /api/shortlists/:shortlistId/members/:userId for removing members
    - Validate organization role and ownership
    - Handle cascade deletion of members when shortlist is deleted
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x] 8.2 Write property tests for shortlists
    - **Property 22: Shortlist creation requires a name**
    - **Property 23: Adding users to shortlists creates correct associations**
    - **Property 24: Shortlist displays all members with information**
    - **Property 25: Removing shortlist members deletes association**
    - **Property 26: Deleting shortlists cascades to members**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**

- [ ] 9. Implement role-based authorization middleware

  - [x] 9.1 Create role checking middleware

    - Implement middleware to verify user roles for protected actions
    - Create helper functions for checking permissions (canEditProfile, canCreatePost, canAccessTalentSearch)
    - Return 403 Forbidden for insufficient permissions
    - _Requirements: 12.2, 12.3, 12.5, 16.4_

  - [x] 9.2 Write property test for authorization
    - **Property 30: Role-based access control prevents unauthorized actions**
    - **Validates: Requirements 12.2, 12.3, 12.5, 16.4**

- [ ] 10. Implement error handling in backend

  - [x] 10.1 Create global error handler middleware

    - Implement error handler for validation errors (400)
    - Implement error handler for authentication errors (401)
    - Implement error handler for authorization errors (403)
    - Implement error handler for not found errors (404)
    - Implement error handler for server errors (500)
    - Ensure error messages are user-friendly and don't expose technical details
    - _Requirements: 15.1, 15.5, 16.1_

  - [x] 10.2 Write property tests for error handling
    - **Property 33: Server errors return user-friendly messages**
    - **Property 37: Expired tokens redirect to login**
    - **Property 38: Unauthenticated access to protected routes redirects to login**
    - **Validates: Requirements 15.1, 15.5, 16.1, 16.3**

- [x] 11. Set up Next.js frontend project structure

  - Create Next.js app with App Router
  - Set up Tailwind CSS configuration
  - Create folder structure (app, components, lib, types, hooks)
  - Install dependencies (axios, react-hook-form, zod, react-hot-toast)
  - Create TypeScript interfaces matching backend models
  - Set up API client with axios instance
  - _Requirements: All frontend requirements_

- [ ] 12. Implement NextAuth v5 authentication

  - [x] 12.1 Configure NextAuth with Credentials provider

    - Set up auth.ts configuration file
    - Configure JWT session strategy
    - Implement authorize function to validate credentials against backend API
    - Set up session callback to include user role
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 12.2 Create authentication pages

    - Create app/signup/page.tsx with role selection
    - Create app/login/page.tsx
    - Implement form validation with Zod
    - Handle authentication errors and display messages
    - Redirect to appropriate pages after auth
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3_

  - [x] 12.3 Write property test for authentication flow
    - **Property 6: Role-based authentication redirection**
    - **Validates: Requirements 2.3**

- [x] 13. Create shared UI components

  - Create Button component with variants
  - Create Input component with validation states
  - Create Select component
  - Create Modal component
  - Create Toast notification setup with react-hot-toast
  - Create ProfileCard component for displaying user summaries
  - Create LoadingSpinner component
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 15.2, 15.3, 15.4_

- [ ] 14. Implement navigation and layout

  - [x] 14.1 Create navigation component

    - Create Navbar component with role-based links
    - Implement mobile responsive navigation (hamburger menu)
    - Add logout functionality
    - Show user name and role in navbar
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [x] 14.2 Create layout wrapper

    - Create root layout with Navbar
    - Set up protected route wrapper component
    - Implement redirect logic for unauthenticated users
    - _Requirements: 16.1_

  - [x] 14.3 Write property test for navigation
    - **Property 31: Navigation displays role-appropriate links**
    - **Property 32: SPA navigation occurs without page reload**
    - **Validates: Requirements 13.1, 13.5**

- [x] 15. Implement landing page

  - Create app/page.tsx with hero section
  - Add headline and subtext
  - Create CTA buttons for different user types
  - Link buttons to signup page with role pre-selection
  - Style with Tailwind CSS using gaming theme
  - _Requirements: None specific, but supports user onboarding_

- [ ] 16. Implement profile onboarding flows

  - [x] 16.1 Create player profile onboarding

    - Create app/onboarding/player/page.tsx
    - Build form with all player profile fields
    - Implement form validation with Zod
    - Submit to POST /api/profiles/player
    - Redirect to player profile page on success
    - _Requirements: 3.1, 3.2_

  - [x] 16.2 Create creator profile onboarding

    - Create app/onboarding/creator/page.tsx
    - Build form with all creator profile fields including social links
    - Implement URL validation
    - Submit to POST /api/profiles/creator
    - Redirect to creator profile page on success
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 16.3 Create organization profile onboarding

    - Create app/onboarding/organization/page.tsx
    - Build form with all organization profile fields
    - Implement validation
    - Submit to POST /api/profiles/organization
    - Redirect to organization profile page on success
    - _Requirements: 5.1, 5.2_

- [ ] 17. Implement profile display pages

  - [x] 17.1 Create player profile page

    - Create app/profile/player/[userId]/page.tsx
    - Fetch player profile data from API
    - Display all profile information (gamer tag, region, rank, etc.)
    - Show portfolio grid
    - Show edit button only for profile owner
    - _Requirements: 3.3, 3.5, 6.3_

  - [x] 17.2 Create creator profile page

    - Create app/profile/creator/[userId]/page.tsx
    - Fetch creator profile data from API
    - Display profile information and social links
    - Show portfolio grid
    - Show edit button only for profile owner
    - _Requirements: 4.4, 6.3_

  - [x] 17.3 Create organization profile page

    - Create app/profile/organization/[userId]/page.tsx
    - Fetch organization profile data from API
    - Display organization information
    - Show list of recruitment posts
    - Show edit button only for profile owner
    - _Requirements: 5.3, 5.5_

- [ ] 18. Implement profile editing

  - [x] 18.1 Create player profile edit page

    - Create app/profile/player/[userId]/edit/page.tsx
    - Pre-populate form with existing profile data
    - Implement form validation
    - Submit to PUT /api/profiles/player/:userId
    - Show success toast on update
    - Redirect back to profile page
    - _Requirements: 3.4_

  - [x] 18.2 Create creator profile edit page

    - Create app/profile/creator/[userId]/edit/page.tsx
    - Pre-populate form with existing data
    - Implement validation including URL validation
    - Submit to PUT /api/profiles/creator/:userId
    - Show success toast on update
    - _Requirements: 4.5_

  - [x] 18.3 Create organization profile edit page

    - Create app/profile/organization/[userId]/edit/page.tsx
    - Pre-populate form with existing data
    - Implement validation
    - Submit to PUT /api/profiles/organization/:userId
    - Show success toast on update
    - _Requirements: 5.4_

  - [x] 18.4 Write property test for profile editing

    - **Property 8: Profile ownership controls visibility of edit features**
    - **Validates: Requirements 3.3, 3.5, 4.4, 5.3, 6.4, 8.5**

- [ ] 19. Implement portfolio management

  - [x] 19.1 Create portfolio item components

    - Create PortfolioGrid component for displaying items
    - Create PortfolioItem component for individual items
    - Create AddPortfolioItem modal/form
    - Create EditPortfolioItem modal/form
    - Implement delete functionality with confirmation
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 19.2 Integrate portfolio into profile pages

    - Add portfolio grid to player profile page
    - Add portfolio grid to creator profile page
    - Show add/edit/delete buttons only for profile owner
    - Handle portfolio item creation, update, and deletion
    - Show success/error toasts
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 20. Implement post creation

  - [x] 20.1 Create post form for players and creators

    - Create app/posts/create/page.tsx
    - Build form for update posts (title, body, optional media URL)
    - Implement validation
    - Submit to POST /api/posts
    - Redirect to feed on success
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 20.2 Create recruitment post form for organizations

    - Create app/posts/create-recruitment/page.tsx
    - Build form for recruitment posts (title, body, game, target role, region)
    - Implement validation
    - Submit to POST /api/posts with type "recruitment"
    - Redirect to feed on success
    - _Requirements: 8.1, 8.2_

  - [x] 20.3 Write property test for post creation

    - **Property 28: Feed item clicks navigate to correct destinations**
    - **Validates: Requirements 11.4**

- [ ] 21. Implement feed page

  - [x] 21.1 Create feed display

    - Create app/feed/page.tsx
    - Fetch posts from GET /api/posts/feed
    - Create PostCard component for displaying posts
    - Display author info, timestamp, content, and media
    - Apply distinct styling for recruitment posts
    - Implement click handlers to navigate to full post or profile
    - _Requirements: 7.4, 7.5, 8.3, 11.1, 11.2, 11.4, 11.5_

  - [x] 21.2 Add pagination to feed

    - Implement "Load More" button or infinite scroll
    - Handle pagination query parameters
    - Show loading state while fetching
    - _Requirements: 11.3_

  - [x] 21.3 Write property test for feed display

    - **Property 29: Viewers can access public content**
    - **Validates: Requirements 12.1, 12.4**

- [ ] 22. Implement talent search for organizations

  - [x] 22.1 Create talent search page

    - Create app/talent-search/page.tsx
    - Restrict access to organization role only
    - Build filter panel with all search criteria (role type, game, region, rank, looking for team)
    - Fetch results from GET /api/search/talent
    - Display results in card grid
    - Show "View Profile" and "Add to Shortlist" buttons on each card
    - Handle empty results state
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 22.2 Write property test for search filtering

    - **Property 11: Organization profiles display associated recruitment posts**
    - **Validates: Requirements 5.5**

- [ ] 23. Implement shortlist management for organizations

  - [x] 23.1 Create shortlist dashboard

    - Create app/shortlists/page.tsx
    - Restrict access to organization role only
    - Fetch shortlists from GET /api/shortlists
    - Display list of shortlists with member counts
    - Add "Create New Shortlist" button
    - _Requirements: 10.1, 10.3_

  - [x] 23.2 Create shortlist detail page

    - Create app/shortlists/[shortlistId]/page.tsx
    - Fetch shortlist members from GET /api/shortlists/:shortlistId/members
    - Display members in table with key stats and profile links
    - Add "Remove" button for each member
    - Implement member removal with confirmation
    - Add "Delete Shortlist" button with confirmation
    - _Requirements: 10.3, 10.4, 10.5_

  - [x] 23.3 Implement add to shortlist functionality

    - Create AddToShortlist modal component
    - Show list of user's shortlists
    - Allow creating new shortlist from modal
    - Submit to POST /api/shortlists/:shortlistId/members
    - Show success toast
    - _Requirements: 10.2_

- [ ] 24. Implement error handling and notifications

  - [x] 24.1 Set up axios interceptors

    - Create axios instance with base URL
    - Add request interceptor to attach JWT token
    - Add response interceptor to handle errors
    - Handle 401 errors by redirecting to login
    - Handle 403 errors with permission denied message
    - Handle network errors with toast notifications
    - _Requirements: 15.1, 15.2, 15.5, 16.1_

  - [x] 24.2 Implement form validation error display

    - Integrate react-hook-form with Zod schemas
    - Display inline error messages for all forms
    - Style error states for inputs
    - _Requirements: 15.3_

  - [x] 24.3 Add success notifications

    - Show success toasts for profile updates
    - Show success toasts for post creation
    - Show success toasts for portfolio actions
    - Show success toasts for shortlist actions
    - _Requirements: 15.4_

  - [x] 24.4 Write property tests for error handling

    - **Property 34: Network failures trigger error notifications**
    - **Property 35: Form validation displays inline errors**
    - **Property 36: Successful actions trigger success notifications**
    - **Validates: Requirements 15.2, 15.3, 15.4**

- [x] 25. Implement responsive design

  - Apply Tailwind responsive classes to all components
  - Test layouts at mobile (320px), tablet (768px), and desktop (1024px+) breakpoints
  - Ensure navigation works on mobile with hamburger menu
  - Ensure forms are usable on mobile devices
  - Test portfolio grids and feed cards on different screen sizes
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [x] 26. Apply gaming theme styling

  - Choose dark color palette suitable for gaming
  - Apply consistent styling across all pages
  - Style buttons, inputs, and cards with gaming aesthetic
  - Add hover effects and transitions
  - Ensure good contrast for readability
  - Test color scheme for accessibility
  - _Requirements: General UI/UX requirements_

- [ ] 27. Create database seed script

  - [x] 27.1 Write seed script

    - Create seed.ts file in backend
    - Generate sample users for all roles (players, creators, organizations, viewers)
    - Generate sample profiles with varied data
    - Generate sample portfolio items with different games
    - Generate sample posts (updates and recruitment)
    - Generate sample shortlists with members
    - Make script idempotent (check for existing data)
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

  - [x] 27.2 Create seed command

    - Add npm script to run seed
    - Document seed script usage in README
    - Test seed script execution
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [x] 28. Final checkpoint - Ensure all tests pass

  - Run all property-based tests
  - Run all unit tests
  - Fix any failing tests
  - Verify all API endpoints work correctly
  - Test authentication and authorization flows
  - Test all user roles and permissions
  - Ensure all tests pass, ask the user if questions arise

- [x] 29. Create documentation

  - Write README for backend with setup instructions
  - Write README for frontend with setup instructions
  - Document API endpoints with request/response examples
  - Document environment variables
  - Create deployment guide
  - Document database schema
  - _Requirements: Developer documentation needs_

- [ ] 30. Prepare for deployment
  - Set up production environment variables
  - Configure CORS for production frontend URL
  - Test production build of Next.js frontend
  - Test production build of Express backend
  - Verify database migrations work on Supabase
  - Set up health check endpoint
  - _Requirements: Deployment considerations_
