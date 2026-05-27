# Database Setup Guide

## Prerequisites

1. Create a Supabase project at https://supabase.com
2. Obtain your database connection string from Supabase project settings
3. Copy the connection string to your `.env` file

## Environment Configuration

Create a `.env` file in the `backend` directory (use `.env.example` as template):

```env
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRATION=15m
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

## Running Migrations

To set up the database schema, run:

```bash
npm run migrate
```

This will:

- Create all required tables (users, profiles, posts, portfolio_items, shortlists)
- Set up foreign key relationships
- Create performance indexes
- Set up constraints and checks

## Database Schema

The database includes the following tables:

### Core Tables

- **users**: User accounts with authentication credentials
- **player_profiles**: Player-specific profile information
- **creator_profiles**: Content creator profile information
- **organization_profiles**: Organization/team profile information

### Content Tables

- **portfolio_items**: Media showcases (videos/images)
- **posts**: User posts (updates and recruitment)

### Organization Features

- **shortlists**: Organization-created talent lists
- **shortlist_members**: Users added to shortlists

## Testing Database Connection

To test the database connection:

```bash
npm test -- connection.test.ts
```

Or start the server and check the health endpoint:

```bash
npm run dev
# Then visit: http://localhost:3001/health/db
```

## Connection Pooling

The database connection uses pg Pool with the following configuration:

- Max connections: 20
- Idle timeout: 30 seconds
- Connection timeout: 2 seconds

## Troubleshooting

### Connection Issues

1. **Verify DATABASE_URL**: Ensure your connection string is correct
2. **Check Supabase status**: Verify your Supabase project is active
3. **Network access**: Ensure your IP is allowed (Supabase allows all by default)
4. **SSL mode**: Supabase requires SSL connections (handled automatically by pg)

### Migration Issues

1. **Permission errors**: Ensure your database user has CREATE TABLE permissions
2. **Existing tables**: The migration script drops existing tables - backup data if needed
3. **Syntax errors**: Check the schema.sql file for any SQL syntax issues

## Database Indexes

Performance indexes are created on:

- User IDs for all profile tables
- Post author IDs and creation timestamps
- Shortlist relationships
- Search fields (game, region, looking_for_team status)

These indexes optimize:

- Profile lookups
- Feed queries
- Talent search filtering
- Shortlist management
