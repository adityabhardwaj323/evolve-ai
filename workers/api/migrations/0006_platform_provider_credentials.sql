-- Server-encrypted provider credentials owned by the platform, not individual users.
CREATE TABLE IF NOT EXISTS platform_provider_credentials (
  id TEXT PRIMARY KEY,
  provider_type TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  encrypted_key TEXT NOT NULL,
  key_iv TEXT NOT NULL,
  masked_key TEXT NOT NULL,
  custom_endpoint TEXT,
  default_model TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  encryption_version INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
