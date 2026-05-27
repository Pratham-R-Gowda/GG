# GGConnect Backend Setup Instructions

## Step 1: Create Supabase Project

1. Go to https://supabase.com and sign up/login
2. Click "New Project"
3. Fill in:
   - **Name**: ggconnect (or your preferred name)
   - **Database Password**: Create a strong password (save this!)
   - **Region**: Choose closest to your location
4. Wait for project to be created (takes ~2 minutes)

## Step 2: Get Database Connection String

1. In your Supabase project, go to **Project Settings** (gear icon)
2. Click **Database** in the left sidebar
3. Scroll to **Connection String** section
4. Select **URI** tab
5. Copy the connection string (it looks like):
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
   ```
6. Replace `[YOUR-PASSWORD]` with the password you created in Step 1

## Step 3: Configure Environment Variables

1. In the `backend` directory, create a `.env` file:

   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and update the `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres
   JWT_SECRET=change-this-to-a-random-secret-key
   JWT_EXPIRATION=15m
   PORT=3001
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   ```

## Step 4: Install Dependencies

```bash
npm install
```

## Step 5: Run Database Migration

```bash
npm run migrate
```

This will create all the necessary tables:

- users
- player_profiles
- creator_profiles
- organization_profiles
- portfolio_items
- posts
- shortlists
- shortlist_members

## Step 6: Verify Setup

Start the development server:

```bash
npm run dev
```

You should see:

```
🚀 Server running on port 3001
📡 Environment: development
🔌 Testing database connection...
Database connection successful: { now: 2024-01-01T00:00:00.000Z }
✅ Database connected successfully
```

Test the health endpoints:

- http://localhost:3001/health
- http://localhost:3001/health/db

## Step 7: Run Tests (Optional)

```bash
npm test
```

## Troubleshooting

### "Connection refused" or "Connection timeout"

- Verify your DATABASE_URL is correct
- Check that your Supabase project is active
- Ensure you replaced [YOUR-PASSWORD] with your actual password

### "Password authentication failed"

- Double-check your database password
- Make sure there are no extra spaces in the connection string
- Try resetting the database password in Supabase settings

### "Permission denied"

- Your database user should have full permissions (default for Supabase)
- Contact Supabase support if issues persist

### Migration fails with "relation already exists"

- The migration script drops existing tables first
- If you have important data, back it up before running migrations
- You can manually drop tables in Supabase SQL Editor if needed

## Next Steps

After successful setup:

1. ✅ Database schema is ready
2. ✅ Connection pooling is configured
3. ✅ Server can connect to database
4. Ready to implement authentication endpoints (Task 3)

## Database Schema Overview

The database includes:

- **4 user roles**: player, creator, organization, viewer
- **3 profile types**: player_profiles, creator_profiles, organization_profiles
- **Content tables**: portfolio_items, posts
- **Organization features**: shortlists, shortlist_members
- **Performance indexes** on all key fields

See `src/db/README.md` for detailed schema documentation.
