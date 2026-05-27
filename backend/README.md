# GGConnect Backend API

Professional talent discovery platform for gaming & esports - Backend API server.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database (Supabase recommended)
- npm or yarn package manager

### Installation

1. **Clone and navigate to backend directory:**

```bash
cd backend
```

2. **Install dependencies:**

```bash
npm install
```

3. **Environment Setup:**

```bash
cp .env.example .env
```

Update `.env` with your configuration:

```env
# Database Configuration
DATABASE_URL="postgresql://username:password@host:port/database"

# JWT Configuration
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRATION=15m

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:3000
```

4. **Database Setup:**

```bash
# Run migrations to create tables
npm run migrate

# Verify database connection
npm run verify

# (Optional) Seed with sample data
npm run seed
```

5. **Start Development Server:**

```bash
npm run dev
```

Server runs on `http://localhost:3001`

## 📋 Available Scripts

| Script            | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start development server with hot reload |
| `npm run build`   | Build for production                     |
| `npm start`       | Start production server                  |
| `npm test`        | Run test suite                           |
| `npm test:watch`  | Run tests in watch mode                  |
| `npm run migrate` | Run database migrations                  |
| `npm run verify`  | Verify database connection               |
| `npm run seed`    | Seed database with sample data           |

## 🏗️ Architecture

### Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js with TypeScript
- **Database:** PostgreSQL (Supabase)
- **Authentication:** JWT tokens
- **Validation:** express-validator
- **Testing:** Jest + Supertest + fast-check (Property-Based Testing)

### Project Structure

```
backend/
├── src/
│   ├── server.ts              # Main server entry point
│   ├── db/                    # Database layer
│   │   ├── connection.ts      # Database connection & query utilities
│   │   ├── migrate.ts         # Database migration script
│   │   ├── verify.ts          # Database verification utility
│   │   ├── seed.ts            # Database seeding script
│   │   └── schema.sql         # Database schema definition
│   ├── routes/                # API route handlers
│   │   ├── auth.ts            # Authentication endpoints
│   │   ├── profiles.ts        # Profile management endpoints
│   │   ├── posts.ts           # Post & feed endpoints
│   │   ├── search.ts          # Talent search endpoints
│   │   └── shortlists.ts      # Shortlist management endpoints
│   ├── middleware/            # Express middleware
│   │   ├── auth.ts            # JWT authentication & authorization
│   │   └── errorHandler.ts    # Global error handling
│   └── types/                 # TypeScript type definitions
├── package.json
├── tsconfig.json
├── jest.config.js
└── README.md
```

## 🔌 API Endpoints

### Base URL: `http://localhost:3001/api`

### Authentication

| Method | Endpoint       | Description       | Auth Required |
| ------ | -------------- | ----------------- | ------------- |
| POST   | `/auth/signup` | Register new user | ❌            |
| POST   | `/auth/login`  | Login user        | ❌            |
| GET    | `/auth/me`     | Get current user  | ✅            |

### Profiles

| Method | Endpoint                         | Description            | Auth Required     |
| ------ | -------------------------------- | ---------------------- | ----------------- |
| POST   | `/profiles/player`               | Create player profile  | ✅ (Player)       |
| GET    | `/profiles/player/:userId`       | Get player profile     | ❌                |
| PUT    | `/profiles/player/:userId`       | Update player profile  | ✅ (Owner)        |
| POST   | `/profiles/creator`              | Create creator profile | ✅ (Creator)      |
| GET    | `/profiles/creator/:userId`      | Get creator profile    | ❌                |
| PUT    | `/profiles/creator/:userId`      | Update creator profile | ✅ (Owner)        |
| POST   | `/profiles/organization`         | Create org profile     | ✅ (Organization) |
| GET    | `/profiles/organization/:userId` | Get org profile        | ❌                |
| PUT    | `/profiles/organization/:userId` | Update org profile     | ✅ (Owner)        |

### Portfolio

| Method | Endpoint                  | Description           | Auth Required |
| ------ | ------------------------- | --------------------- | ------------- |
| POST   | `/portfolio`              | Create portfolio item | ✅            |
| GET    | `/portfolio/user/:userId` | Get user's portfolio  | ❌            |
| PUT    | `/portfolio/:itemId`      | Update portfolio item | ✅ (Owner)    |
| DELETE | `/portfolio/:itemId`      | Delete portfolio item | ✅ (Owner)    |

### Posts & Feed

| Method | Endpoint              | Description        | Auth Required |
| ------ | --------------------- | ------------------ | ------------- |
| POST   | `/posts`              | Create post        | ✅            |
| GET    | `/posts/feed`         | Get community feed | ❌            |
| GET    | `/posts/user/:userId` | Get user's posts   | ❌            |
| PUT    | `/posts/:postId`      | Update post        | ✅ (Owner)    |
| DELETE | `/posts/:postId`      | Delete post        | ✅ (Owner)    |

### Talent Search

| Method | Endpoint         | Description               | Auth Required     |
| ------ | ---------------- | ------------------------- | ----------------- |
| GET    | `/search/talent` | Search players & creators | ✅ (Organization) |

**Query Parameters:**

- `roleType`: 'player' or 'creator'
- `game`: Game name filter
- `region`: Region filter
- `rank`: Rank filter (players only)
- `lookingForTeam`: 'true' or 'false' (players only)

### Shortlists

| Method | Endpoint                                   | Description             | Auth Required     |
| ------ | ------------------------------------------ | ----------------------- | ----------------- |
| POST   | `/shortlists`                              | Create shortlist        | ✅ (Organization) |
| GET    | `/shortlists`                              | Get org's shortlists    | ✅ (Organization) |
| DELETE | `/shortlists/:shortlistId`                 | Delete shortlist        | ✅ (Owner)        |
| POST   | `/shortlists/:shortlistId/members`         | Add member to shortlist | ✅ (Owner)        |
| GET    | `/shortlists/:shortlistId/members`         | Get shortlist members   | ✅ (Owner)        |
| DELETE | `/shortlists/:shortlistId/members/:userId` | Remove member           | ✅ (Owner)        |

## 🔐 Authentication & Authorization

### JWT Authentication

The API uses JWT tokens for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### User Roles

- **Player:** Competitive gamers
- **Creator:** Content creators
- **Organization:** Teams/orgs with recruitment capabilities
- **Viewer:** Read-only access

### Role-Based Access Control

- Profile endpoints require ownership or appropriate role
- Talent search restricted to organizations
- Shortlist management restricted to organizations
- Portfolio management restricted to owners

## 📊 Database Schema

### Core Tables

- **users:** User accounts with roles
- **player_profiles:** Player-specific profile data
- **creator_profiles:** Creator-specific profile data
- **organization_profiles:** Organization-specific profile data
- **portfolio_items:** User portfolio items (videos/images)
- **posts:** Community posts and recruitment listings
- **shortlists:** Organization talent shortlists
- **shortlist_members:** Shortlist membership associations

### Key Relationships

- One-to-one: User → Profile (by role)
- One-to-many: User → Portfolio Items
- One-to-many: User → Posts
- One-to-many: Organization → Shortlists
- Many-to-many: Shortlists ↔ Users (via shortlist_members)

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test:watch

# Run specific test file
npm test auth.test.ts
```

### Test Types

1. **Unit Tests:** Individual function/endpoint testing
2. **Integration Tests:** Full request/response cycle testing
3. **Property-Based Tests:** Automated testing with generated inputs using fast-check

### Test Coverage

- Authentication flows
- Profile CRUD operations
- Portfolio management
- Post creation and feed
- Talent search functionality
- Shortlist management
- Authorization and permissions

## 🚀 Production Deployment

### Build for Production

```bash
npm run build
npm start
```

### Environment Variables

Ensure these are set in production:

```env
DATABASE_URL=<production-database-url>
JWT_SECRET=<strong-random-secret>
JWT_EXPIRATION=15m
PORT=3001
NODE_ENV=production
FRONTEND_URL=<production-frontend-url>
```

### Health Checks

- `GET /health` - Server status
- `GET /health/db` - Database connection status

## 🔧 Development

### Adding New Endpoints

1. Create route handler in appropriate file under `src/routes/`
2. Add authentication/authorization middleware as needed
3. Implement request validation using express-validator
4. Add comprehensive tests
5. Update this documentation

### Database Changes

1. Update `src/db/schema.sql` with new tables/columns
2. Run `npm run migrate` to apply changes
3. Update seed script if needed
4. Add tests for new functionality

### Error Handling

The API uses a global error handler that provides:

- Consistent error response format
- Appropriate HTTP status codes
- User-friendly error messages
- Development vs production error details

## 📝 API Response Format

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response

```json
{
  "success": false,
  "error": "Error message",
  "details": [...] // Validation errors (if applicable)
}
```

## 🤝 Contributing

1. Follow TypeScript best practices
2. Add tests for new functionality
3. Use consistent error handling
4. Update documentation
5. Follow existing code style and patterns

## 📄 License

MIT License - see LICENSE file for details.
