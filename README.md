# 🎮 GGConnect - Gaming Talent Marketplace

**Professional talent discovery platform connecting players, creators, and esports organizations.**

GGConnect is a comprehensive platform that enables competitive gamers and content creators to showcase their skills while helping esports organizations discover and recruit top talent.

## ✨ Features

### 🎯 For Players

- **Professional Profiles** - Showcase gaming achievements, ranks, and tournament history
- **Portfolio Management** - Upload highlight videos and screenshots
- **Team Availability** - Signal when looking for team opportunities
- **Community Engagement** - Share updates and connect with the gaming community

### 📹 For Creators

- **Creator Profiles** - Display content statistics and social media presence
- **Content Portfolio** - Showcase best videos and creative work
- **Audience Metrics** - Display follower counts across platforms
- **Brand Opportunities** - Connect with organizations for partnerships

### 🏢 For Organizations

- **Advanced Talent Search** - Filter by game, region, rank, and availability
- **Shortlist Management** - Create and manage talent recruitment lists
- **Recruitment Posts** - Post job opportunities and team openings
- **Profile Analytics** - Access detailed player and creator statistics

### 👥 For Everyone

- **Community Feed** - Browse updates, highlights, and recruitment posts
- **Profile Discovery** - Explore player and creator profiles
- **Real-time Notifications** - Stay updated on platform activity
- **Responsive Design** - Seamless experience across all devices

## 🏗️ Architecture

### Tech Stack

**Frontend (Next.js 14)**

- **Framework:** Next.js 14 with App Router
- **Language:** TypeScript + React 18
- **Styling:** Tailwind CSS with gaming theme
- **Authentication:** NextAuth v5 with JWT
- **Forms:** React Hook Form + Zod validation
- **HTTP Client:** Axios with interceptors
- **Notifications:** React Hot Toast

**Backend (Express.js)**

- **Runtime:** Node.js + Express.js
- **Language:** TypeScript
- **Database:** PostgreSQL (Supabase)
- **Authentication:** JWT tokens + bcrypt
- **Validation:** express-validator
- **Testing:** Jest + Supertest + fast-check

### Project Structure

```
ggconnect/
├── 📁 backend/              # Express.js API server
│   ├── 📁 src/
│   │   ├── 🚀 server.ts     # Main server entry point
│   │   ├── 📁 db/           # Database layer & migrations
│   │   ├── 📁 routes/       # API endpoints
│   │   ├── 📁 middleware/   # Auth & error handling
│   │   └── 📁 types/        # TypeScript definitions
│   ├── 📄 package.json
│   ├── 📄 README.md         # Backend documentation
│   └── ⚙️ tsconfig.json
│
├── 📁 frontend/             # Next.js React application
│   ├── 📁 src/
│   │   ├── 📁 app/          # Next.js App Router pages
│   │   ├── 📁 components/   # Reusable React components
│   │   ├── 📁 lib/          # Utilities & configurations
│   │   ├── 📁 types/        # TypeScript definitions
│   │   └── 📁 hooks/        # Custom React hooks
│   ├── 📄 package.json
│   ├── 📄 README.md         # Frontend documentation
│   └── ⚙️ tsconfig.json
│
├── 📁 .kiro/specs/ggconnect/ # Project specifications
│   ├── 📋 requirements.md   # Feature requirements
│   ├── 🎨 design.md         # System design document
│   └── ✅ tasks.md          # Implementation tasks
│
└── 📖 README.md             # This file
```

## Getting Started

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database (Supabase account recommended)
- npm or yarn package manager

### Backend Setup

1. Navigate to backend directory:

```bash
cd backend
```

2. Install dependencies:

```bash
npm install
```

3. **Set up Supabase Database** (see `backend/SETUP.md` for detailed instructions):

   - Create a Supabase project at https://supabase.com
   - Get your database connection string
   - Copy `.env.example` to `.env`
   - Update `DATABASE_URL` in `.env` with your Supabase connection string

4. Run database migrations:

```bash
npm run migrate
```

5. Verify database setup:

```bash
npm run verify
```

6. (Optional) Seed database with sample data:

```bash
npm run seed
```

This will create sample users, profiles, posts, and shortlists for testing.

7. Start development server:

```bash
npm run dev
```

Backend will run on `http://localhost:3001`

**Health Check Endpoints:**

- `http://localhost:3001/health` - Server status
- `http://localhost:3001/health/db` - Database connection status

### Frontend Setup

1. Navigate to frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Create `.env.local` file from example:

```bash
cp .env.example .env.local
```

4. Update `.env.local` with your configuration

5. Start development server:

```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

## Features

### User Roles

- **Player**: Competitive gamers with profiles, portfolios, and stats
- **Creator**: Content creators with social links and portfolios
- **Organization**: Teams/orgs with talent search and recruitment tools
- **Viewer**: Read-only access to public content

### Core Features

- ✅ Role-based authentication and authorization
- ✅ Profile management for all user types
- ✅ Portfolio showcasing (videos/images)
- ✅ Post creation and feed
- ✅ Talent search and filtering (Organizations)
- ✅ Shortlist management (Organizations)
- ✅ Responsive design
- ✅ Error handling and notifications

## Development

### Running Tests

Backend:

```bash
cd backend
npm test
```

Frontend:

```bash
cd frontend
npm test
```

### Building for Production

Backend:

```bash
cd backend
npm run build
npm start
```

Frontend:

```bash
cd frontend
npm run build
npm start
```

## 🚀 Live Demo

**Try GGConnect:** [Demo Link] _(Coming Soon)_

**Sample Accounts:**

- **Player:** `alex.johnson@example.com` / `password123`
- **Creator:** `jake.miller@example.com` / `password123`
- **Organization:** `contact@teamvelocity.com` / `password123`

## 📊 Database Schema

### Core Entities

```mermaid
erDiagram
    USERS ||--o| PLAYER_PROFILES : has
    USERS ||--o| CREATOR_PROFILES : has
    USERS ||--o| ORGANIZATION_PROFILES : has
    USERS ||--o{ PORTFOLIO_ITEMS : owns
    USERS ||--o{ POSTS : authors
    USERS ||--o{ SHORTLISTS : creates
    SHORTLISTS ||--o{ SHORTLIST_MEMBERS : contains

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        enum role
        timestamp created_at
    }

    PLAYER_PROFILES {
        int id PK
        int user_id FK
        string gamer_tag
        string region
        string primary_game
        string rank
        boolean looking_for_team
    }

    POSTS {
        int id PK
        int author_id FK
        enum type
        string title
        text body
        string game
        timestamp created_at
    }
```

## 🔌 API Reference

### Base URL: `http://localhost:3001/api`

### Authentication Endpoints

```http
POST   /auth/signup          # Register new user
POST   /auth/login           # Authenticate user
GET    /auth/me              # Get current user info
```

### Profile Management

```http
POST   /profiles/{role}      # Create role-specific profile
GET    /profiles/{role}/:id  # Get public profile
PUT    /profiles/{role}/:id  # Update profile (owner only)
```

### Content & Portfolio

```http
POST   /portfolio            # Create portfolio item
GET    /portfolio/user/:id   # Get user's portfolio
PUT    /portfolio/:itemId    # Update portfolio item
DELETE /portfolio/:itemId    # Delete portfolio item

POST   /posts                # Create community post
GET    /posts/feed           # Get community feed
DELETE /posts/:postId        # Delete post (owner only)
```

### Talent Discovery (Organizations Only)

```http
GET    /search/talent        # Search players & creators
POST   /shortlists           # Create talent shortlist
GET    /shortlists           # Get organization's shortlists
POST   /shortlists/:id/members  # Add member to shortlist
```

**Search Parameters:**

- `roleType`: 'player' | 'creator'
- `game`: Game name filter
- `region`: Geographic region
- `rank`: Skill level (players)
- `lookingForTeam`: Availability status

_📚 Complete API documentation: [Backend README](backend/README.md)_

## 🎨 User Interface

### Gaming-Themed Design System

**Color Palette:**

- **Primary:** Dark grays (`#111827`, `#1f2937`) for backgrounds
- **Accent:** Blue (`#2563eb`) for primary actions
- **Success:** Green (`#10b981`) for positive states
- **Warning:** Red (`#ef4444`) for errors and alerts
- **Gaming:** Purple, pink accents for platform-specific elements

**Typography & Spacing:**

- Clean, modern fonts optimized for readability
- Consistent spacing scale (4px base unit)
- Gaming-appropriate iconography and emojis

### Responsive Breakpoints

```css
Mobile:  320px - 767px   (Single column, touch-optimized)
Tablet:  768px - 1023px  (Two-column layouts)
Desktop: 1024px+         (Multi-column, full features)
```

## 🧪 Testing Strategy

### Backend Testing

- **Unit Tests:** Individual function testing
- **Integration Tests:** Full API endpoint testing
- **Property-Based Tests:** Automated testing with generated inputs
- **Database Tests:** Schema validation and data integrity

### Frontend Testing

- **Component Tests:** React Testing Library
- **Integration Tests:** User flow testing
- **E2E Tests:** Critical path validation
- **Accessibility Tests:** Screen reader compatibility

**Run Tests:**

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```

## 📈 Performance & Scalability

### Optimization Features

- **Database Indexing:** Optimized queries for search and filtering
- **Connection Pooling:** Efficient database connection management
- **Image Optimization:** Next.js automatic image optimization
- **Code Splitting:** Route-based bundle splitting
- **Caching:** Strategic caching for static content

### Monitoring & Analytics

- **Health Checks:** `/health` and `/health/db` endpoints
- **Error Tracking:** Comprehensive error logging
- **Performance Metrics:** Response time monitoring
- **User Analytics:** Platform usage insights

## 🔒 Security Features

### Authentication & Authorization

- **JWT Tokens:** Secure, stateless authentication
- **Password Hashing:** bcrypt with salt rounds
- **Role-Based Access:** Granular permission system
- **Session Management:** Secure token handling

### Data Protection

- **Input Validation:** Server-side validation for all inputs
- **SQL Injection Prevention:** Parameterized queries
- **XSS Protection:** Content sanitization
- **CORS Configuration:** Controlled cross-origin requests

## 🚀 Deployment Guide

### Prerequisites

- Node.js 18+ runtime
- PostgreSQL database (Supabase recommended)
- Domain with SSL certificate

### Environment Setup

**Backend (.env):**

```env
DATABASE_URL=postgresql://user:pass@host:port/db
JWT_SECRET=your-super-secret-key
PORT=3001
NODE_ENV=production
FRONTEND_URL=https://your-domain.com
```

**Frontend (.env.local):**

```env
NEXT_PUBLIC_API_URL=https://api.your-domain.com
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-nextauth-secret
```

### Deployment Steps

1. **Database Setup:**

```bash
cd backend
npm run migrate  # Create tables
npm run seed     # Add sample data (optional)
```

2. **Backend Deployment:**

```bash
cd backend
npm run build
npm start
```

3. **Frontend Deployment:**

```bash
cd frontend
npm run build
npm start
```

### Recommended Hosting

- **Frontend:** Vercel, Netlify, or AWS Amplify
- **Backend:** Railway, Render, or AWS EC2
- **Database:** Supabase, PlanetScale, or AWS RDS

## 🤝 Contributing

We welcome contributions! Please see our contributing guidelines:

### Development Setup

```bash
# Clone repository
git clone https://github.com/your-org/ggconnect.git
cd ggconnect

# Install dependencies
cd backend && npm install
cd ../frontend && npm install

# Start development servers
cd backend && npm run dev    # Port 3001
cd frontend && npm run dev   # Port 3000
```

### Contribution Guidelines

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Code Standards

- **TypeScript** for all new code
- **ESLint + Prettier** for code formatting
- **Jest** tests for new features
- **Conventional Commits** for commit messages

## 📞 Support & Community

### Getting Help

- **📖 Documentation:** [Backend](backend/README.md) | [Frontend](frontend/README.md)
- **🐛 Bug Reports:** [GitHub Issues](https://github.com/your-org/ggconnect/issues)
- **💡 Feature Requests:** [GitHub Discussions](https://github.com/your-org/ggconnect/discussions)
- **💬 Community:** [Discord Server] _(Coming Soon)_

### Roadmap

- [ ] **Mobile App** - React Native mobile application
- [ ] **Real-time Chat** - In-app messaging system
- [ ] **Tournament Integration** - Tournament bracket management
- [ ] **Analytics Dashboard** - Advanced metrics and insights
- [ ] **API v2** - GraphQL API with enhanced features

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

**Built with ❤️ for the gaming community**

_GGConnect - Where talent meets opportunity in esports_
