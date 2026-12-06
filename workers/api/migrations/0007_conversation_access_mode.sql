ALTER TABLE conversations
ADD COLUMN access_mode TEXT NOT NULL DEFAULT 'platform'
CHECK (access_mode IN ('platform', 'byok'));

CREATE INDEX IF NOT EXISTS idx_conversations_access_mode
ON conversations(user_id, access_mode, updated_at);
