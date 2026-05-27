# GGConnect Frontend

Professional talent discovery platform for gaming & esports - Next.js React application.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Backend API server running (see backend/README.md)
- npm or yarn package manager

### Installation

1. **Navigate to frontend directory:**

```bash
cd frontend
```

2. **Install dependencies:**

```bash
npm install
```

3. **Environment Setup:**

```bash
cp .env.example .env.local
```

Update `.env.local` with your configuration:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-change-this-in-production
```

4. **Start Development Server:**

```bash
npm run dev
```

Application runs on `http://localhost:3000`

## 📋 Available Scripts

| Script          | Description                              |
| --------------- | ---------------------------------------- |
| `npm run dev`   | Start development server with hot reload |
| `npm run build` | Build for production                     |
| `npm start`     | Start production server                  |
| `npm run lint`  | Run ESLint                               |
| `npm test`      | Run test suite                           |

## 🏗️ Architecture

### Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Runtime:** React 18 with TypeScript
- **Styling:** Tailwind CSS
- **Authentication:** NextAuth v5
- **Forms:** React Hook Form + Zod validation
- **HTTP Client:** Axios with interceptors
- **Notifications:** React Hot Toast
- **State Management:** React hooks + Context (where needed)

### Project Structure

```
frontend/
├── src/
│   ├── app/                   # Next.js App Router pages
│   │   ├── page.tsx           # Landing page
│   │   ├── layout.tsx         # Root layout
│   │   ├── login/             # Authentication pages
│   │   ├── signup/
│   │   ├── onboarding/        # Role-specific onboarding
│   │   │   ├── player/
│   │   │   ├── creator/
│   │   │   └── organization/
│   │   ├── profile/           # Profile pages
│   │   │   ├── player/
│   │   │   ├── creator/
│   │   │   └── organization/
│   │   ├── feed/              # Community feed
│   │   ├── posts/             # Post creation
│   │   ├── talent-search/     # Talent search (orgs only)
│   │   ├── shortlists/        # Shortlist management (orgs only)
│   │   └── api/               # NextAuth API routes
│   ├── components/            # Reusable React components
│   │   ├── ui/                # Base UI components
│   │   ├── portfolio/         # Portfolio-specific components
│   │   ├── shortlists/        # Shortlist-specific components
│   │   ├── feed/              # Feed-specific components
│   │   ├── Layout.tsx         # Main layout wrapper
│   │   ├── Navbar.tsx         # Navigation component
│   │   └── ProtectedRoute.tsx # Route protection
│   ├── lib/                   # Utility libraries
│   │   ├── api.ts             # Axios configuration & interceptors
│   │   ├── auth.ts            # NextAuth configuration
│   │   └── utils.ts           # General utilities
│   ├── types/                 # TypeScript type definitions
│   │   ├── index.ts           # Main type definitions
│   │   └── next-auth.d.ts     # NextAuth type extensions
│   └── hooks/                 # Custom React hooks
├── public/                    # Static assets
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## 🎨 UI Components

### Base Components (`src/components/ui/`)

- **Button:** Configurable button with variants and loading states
- **Input:** Form input with validation error display
- **Select:** Dropdown select with options
- **Modal:** Reusable modal dialog
- **LoadingSpinner:** Loading indicator with size variants

### Feature Components

- **ProfileCard:** User profile summary cards
- **PortfolioGrid:** Portfolio item display grid
- **PostCard:** Community post display
- **Navbar:** Main navigation with role-based links
- **ProtectedRoute:** Route access control

## 🔐 Authentication Flow

### NextAuth v5 Integration

The app uses NextAuth v5 with a custom credentials provider that authenticates against the backend API.

### Authentication Pages

- **Signup (`/signup`):** User registration with role selection
- **Login (`/login`):** User authentication
- **Onboarding (`/onboarding/{role}`):** Role-specific profile creation

### Protected Routes

Routes are protected based on user roles:

- **Public:** Landing page, profiles (view-only)
- **Authenticated:** Feed, profile editing, post creation
- **Organization Only:** Talent search, shortlist management

### Session Management

```typescript
// Get current session
const { data: session, status } = useSession();

// Access user data
const user = session?.user as User;
```

## 🎯 User Roles & Features

### Player

- ✅ Create and manage gaming profile
- ✅ Build portfolio with highlights
- ✅ Post community updates
- ✅ Browse feed and other profiles
- ✅ Indicate team availability

### Creator

- ✅ Create and manage creator profile
- ✅ Link social media accounts
- ✅ Build content portfolio
- ✅ Post community updates
- ✅ Display follower statistics

### Organization

- ✅ Create and manage organization profile
- ✅ Post recruitment listings
- ✅ Search for talent with filters
- ✅ Create and manage shortlists
- ✅ Browse player and creator profiles

### Viewer

- ✅ Browse public content
- ✅ View profiles and posts
- ❌ Cannot create content or profiles

## 📱 Pages & Features

### Landing Page (`/`)

- Hero section with role-specific CTAs
- Feature highlights
- Navigation to signup/login

### Profile Management

- **View:** `/profile/{role}/{userId}` - Public profile display
- **Edit:** `/profile/{role}/{userId}/edit` - Profile editing (owner only)
- **Onboarding:** `/onboarding/{role}` - Initial profile creation

### Community Features

- **Feed:** `/feed` - Community posts and recruitment listings
- **Create Post:** `/posts/create` - General community posts
- **Create Recruitment:** `/posts/create-recruitment` - Job postings (orgs only)

### Talent Discovery (Organizations)

- **Search:** `/talent-search` - Advanced talent search with filters
- **Shortlists:** `/shortlists` - Shortlist management dashboard
- **Shortlist Detail:** `/shortlists/{id}` - Individual shortlist management

## 🎨 Styling & Theme

### Tailwind CSS Configuration

The app uses a custom gaming-themed color palette:

```css
/* Primary Colors */
bg-gray-900    /* Main background */
bg-gray-800    /* Card backgrounds */
bg-blue-600    /* Primary actions */
bg-green-500   /* Success states */
bg-red-600     /* Error states */

/* Text Colors */
text-white     /* Primary text */
text-gray-300  /* Secondary text */
text-gray-400  /* Muted text */
```

### Responsive Design

All components are mobile-first responsive:

- **Mobile:** 320px+ (single column layouts)
- **Tablet:** 768px+ (two-column layouts)
- **Desktop:** 1024px+ (multi-column layouts)

### Gaming Aesthetic

- Dark color scheme suitable for gaming
- Hover effects and smooth transitions
- Gaming-appropriate iconography
- Professional esports styling

## 🔌 API Integration

### Axios Configuration (`src/lib/api.ts`)

```typescript
// Automatic token attachment
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401, 403, 404, 500 errors
    // Show appropriate toast notifications
    // Redirect to login on auth errors
  }
);
```

### Error Handling

- **Network Errors:** Toast notifications
- **Validation Errors:** Inline form error display
- **Auth Errors:** Automatic redirect to login
- **Permission Errors:** Redirect to unauthorized page

## 📝 Form Handling

### React Hook Form + Zod

All forms use React Hook Form with Zod schema validation:

```typescript
const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
});

const {
  register,
  handleSubmit,
  formState: { errors },
} = useForm({
  resolver: zodResolver(schema),
});
```

### Form Components

- Automatic error display
- Loading states during submission
- Success notifications
- Validation on blur and submit

## 🧪 Testing

### Test Setup

```bash
# Run tests
npm test

# Run tests in watch mode
npm test -- --watch
```

### Testing Strategy

- **Component Tests:** React Testing Library
- **Integration Tests:** Full user flows
- **E2E Tests:** Critical user journeys
- **Accessibility Tests:** Screen reader compatibility

## 🚀 Production Deployment

### Build for Production

```bash
npm run build
npm start
```

### Environment Variables

Production environment variables:

```env
NEXT_PUBLIC_API_URL=https://your-api-domain.com
NEXTAUTH_URL=https://your-frontend-domain.com
NEXTAUTH_SECRET=<strong-random-secret>
```

### Performance Optimizations

- **Next.js Image Optimization:** Automatic image optimization
- **Code Splitting:** Automatic route-based code splitting
- **Static Generation:** Static pages where possible
- **Bundle Analysis:** Use `npm run analyze` to check bundle size

## 🔧 Development

### Adding New Pages

1. Create page component in `src/app/`
2. Add navigation links in `Navbar.tsx`
3. Add route protection if needed
4. Update TypeScript types
5. Add tests

### Adding New Components

1. Create component in appropriate directory
2. Export from index file if needed
3. Add TypeScript props interface
4. Include error handling
5. Add tests and documentation

### State Management

- **Local State:** useState for component-specific state
- **Form State:** React Hook Form for form data
- **Global State:** Context API for shared state (minimal usage)
- **Server State:** React Query for API data (if needed)

## 📱 Mobile Responsiveness

### Breakpoints

```css
sm:   640px   /* Small devices */
md:   768px   /* Medium devices */
lg:   1024px  /* Large devices */
xl:   1280px  /* Extra large devices */
```

### Mobile-First Design

- Touch-friendly button sizes
- Readable font sizes
- Optimized navigation (hamburger menu)
- Responsive images and grids

## 🎯 User Experience

### Loading States

- Skeleton screens for content loading
- Button loading states during actions
- Page-level loading indicators
- Optimistic updates where appropriate

### Error States

- Graceful error boundaries
- User-friendly error messages
- Retry mechanisms
- Fallback content

### Success Feedback

- Toast notifications for actions
- Visual confirmation of state changes
- Progress indicators for multi-step flows

## 🤝 Contributing

1. Follow React and Next.js best practices
2. Use TypeScript for all new code
3. Add tests for new components
4. Follow existing styling patterns
5. Update documentation for new features

## 📄 License

MIT License - see LICENSE file for details.
