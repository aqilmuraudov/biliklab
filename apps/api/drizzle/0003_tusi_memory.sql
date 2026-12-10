-- =============================================================================
-- Tusi — şagirdlə söhbət yaddaşı (qısa xülasə və son müzakirə olunan mövzular)
-- =============================================================================

CREATE TABLE IF NOT EXISTS user_ai_memory (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  summary_text TEXT NOT NULL DEFAULT '',
  last_topics_json TEXT NOT NULL DEFAULT '[]',
  message_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
