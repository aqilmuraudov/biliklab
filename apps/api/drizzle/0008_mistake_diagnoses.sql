CREATE TABLE IF NOT EXISTS mistake_diagnoses (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL CHECK (subject_id IN ('math', 'az_lang', 'english')),
  chosen_answer TEXT,
  probe_text TEXT NOT NULL,
  student_reply TEXT,
  stuck_point TEXT,
  explanation_text TEXT,
  status TEXT NOT NULL DEFAULT 'probe' CHECK (status IN ('probe', 'explained', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_mistake_diagnoses_user_status ON mistake_diagnoses(user_id, status);
CREATE INDEX IF NOT EXISTS idx_mistake_diagnoses_user_topic ON mistake_diagnoses(user_id, topic_id, status);
