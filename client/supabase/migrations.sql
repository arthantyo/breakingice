-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  linkedin_id TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  image TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create connection_history table
CREATE TABLE IF NOT EXISTS connection_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user1_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('pending', 'accepted', 'rejected')) DEFAULT 'pending',
  user1_name TEXT NOT NULL,
  user2_name TEXT NOT NULL,
  room_id TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMP,
  UNIQUE(user1_id, user2_id)
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_connection_history_user1 ON connection_history(user1_id);
CREATE INDEX IF NOT EXISTS idx_connection_history_user2 ON connection_history(user2_id);
CREATE INDEX IF NOT EXISTS idx_connection_history_status ON connection_history(status);
