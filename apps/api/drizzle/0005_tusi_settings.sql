CREATE TABLE IF NOT EXISTS tusi_settings_revisions (
  revision INTEGER PRIMARY KEY AUTOINCREMENT,
  teaching_guidance TEXT NOT NULL,
  changed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
