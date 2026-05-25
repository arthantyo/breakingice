# Supabase Setup Guide for BreakTheIce

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in
3. Create a new project
4. Copy your project URL and anon key

## 2. Add Environment Variables

Create a `.env.local` file in the `client` folder with:

```
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
NEXTAUTH_SECRET=your_secret_here
NEXTAUTH_URL=http://localhost:3000
LINKEDIN_CLIENT_ID=your_linkedin_client_id_here
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret_here
```

## 3. Create Database Schema

1. Go to your Supabase project dashboard
2. Navigate to "SQL Editor"
3. Click "New Query"
4. Copy and paste the SQL from `supabase/migrations.sql`
5. Click "Run"

This will create:

- `users` table - stores user profile data
- `connection_history` table - stores all connections between users

## 4. Database Tables

### users

- `id` (UUID) - Primary key
- `linkedin_id` (TEXT) - LinkedIn ID
- `email` (TEXT) - User email
- `name` (TEXT) - User name
- `image` (TEXT) - Profile picture URL
- `created_at` (TIMESTAMP) - Account creation date

### connection_history

- `id` (UUID) - Primary key
- `user1_id` (UUID) - First user's ID
- `user2_id` (UUID) - Second user's ID
- `user1_name` (TEXT) - First user's name
- `user2_name` (TEXT) - Second user's name
- `status` (TEXT) - 'pending', 'accepted', or 'rejected'
- `room_id` (TEXT) - Video call room ID
- `created_at` (TIMESTAMP) - When connection was initiated
- `accepted_at` (TIMESTAMP) - When connection was accepted

## 5. How It Works

### On OAuth Sign-in

- User data is automatically saved to the `users` table via the `signIn` callback

### On Connection Exchange

- When both users accept a connection, a record is created in `connection_history`
- Status is set to "accepted" with timestamp
- Both users' information is stored for reference

### Connection History

- Users can view their connection history at any time
- The app stores when connections were made and accepted
- Users can see who they've successfully connected with

## 6. Querying Connection History

Use the `getUserConnections()` function from `lib/connections.ts` to fetch a user's connections:

```typescript
import { getUserConnections } from "@/lib/connections";

const connections = await getUserConnections(userEmail);
```

## 7. RLS (Row Level Security)

For production, you should enable RLS policies to ensure users can only access their own data. This is optional for development but recommended for production.
