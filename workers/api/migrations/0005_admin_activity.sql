-- Track recent authenticated activity for the owner-only admin overview.
ALTER TABLE users ADD COLUMN last_seen_at DATETIME;
CREATE INDEX IF NOT EXISTS idx_users_last_seen ON users(last_seen_at);
