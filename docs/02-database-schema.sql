-- =============================================================================
-- BilikLab — Cloudflare D1 (SQLite) Verilənlər Bazası Sxemi (v1.0)
-- =============================================================================
-- Qeydlər:
--   * D1 row-read əsaslı limitə sahib olduğu üçün bütün əsas sorğular indekslənib.
--   * Tarixlər ISO-8601 UTC formatında TEXT kimi saxlanılır (strftime uyğun).
--   * Məbləğlər qəpiklə INTEGER kimi saxlanılır (5.00 AZN = 500).
-- =============================================================================

PRAGMA foreign_keys = ON;

-- -----------------------------------------------------------------------------
-- 1. İSTİFADƏÇİLƏR, SESSİYALAR VƏ ABUNƏLİKLƏR
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id                          TEXT PRIMARY KEY,
  student_uid                 TEXT NOT NULL UNIQUE, -- Oxunaqlı unikal şagird ID-si (məs: 'BL-48291')
  email                       TEXT UNIQUE,
  phone                       TEXT UNIQUE,
  password_hash               TEXT,
  auth_provider               TEXT NOT NULL DEFAULT 'email' CHECK (auth_provider IN ('email', 'phone', 'google', 'apple')),
  full_name                   TEXT NOT NULL,
  avatar_url                  TEXT,
  grade                       INTEGER NOT NULL DEFAULT 11 CHECK (grade IN (9, 10, 11)),
  exam_group                  INTEGER NOT NULL DEFAULT 1 CHECK (exam_group BETWEEN 1 AND 5),
  sub_group                   TEXT CHECK (sub_group IN ('RK', 'RI', 'DT', 'TC') OR sub_group IS NULL),
  target_score                INTEGER NOT NULL DEFAULT 500 CHECK (target_score BETWEEN 100 AND 700),
  target_major                TEXT,
  daily_goal_minutes          INTEGER NOT NULL DEFAULT 25,
  onboarding_tutorial_watched INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_tutorial_watched IN (0, 1)),
  streak_days                 INTEGER NOT NULL DEFAULT 0,
  longest_streak              INTEGER NOT NULL DEFAULT 0,
  total_xp                    INTEGER NOT NULL DEFAULT 0,
  last_active_date            TEXT, -- YYYY-MM-DD (Asia/Baku)
  role                        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'editor', 'admin')),
  created_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  device_name        TEXT,
  platform           TEXT CHECK (platform IN ('ios', 'android', 'web')),
  expires_at         TEXT NOT NULL,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan            TEXT NOT NULL CHECK (plan IN ('free', 'pro_monthly', 'pro_yearly')),
  status          TEXT NOT NULL CHECK (status IN ('active', 'expired', 'cancelled', 'grace_period')),
  provider        TEXT NOT NULL CHECK (provider IN ('apple_iap', 'google_play', 'web_card', 'm10', 'promo')),
  external_ref    TEXT,
  price_qepik     INTEGER NOT NULL DEFAULT 500, -- 500 qəpik = 5.00 AZN
  starts_at       TEXT NOT NULL,
  expires_at      TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON subscriptions(user_id, status, expires_at);

-- -----------------------------------------------------------------------------
-- 2. DİM KURİKULUMU: FƏNLƏR, BÖLMƏLƏR, MÖVZULAR VƏ MİKRO-DƏRS KARTLARI
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS subjects (
  id                    TEXT PRIMARY KEY, -- məs: 'math', 'az_lang', 'english'
  name_az               TEXT NOT NULL,
  short_name_az         TEXT NOT NULL,
  icon_name             TEXT NOT NULL,
  accent_hex            TEXT NOT NULL,
  exam_stage            TEXT NOT NULL CHECK (exam_stage IN ('buraxilis', 'blok', 'both')),
  applicable_groups_json TEXT NOT NULL, -- məs: '[1,2,3,4,5]'
  is_active             INTEGER NOT NULL DEFAULT 1,
  sort_order            INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS units (
  id             TEXT PRIMARY KEY,
  subject_id     TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  grade          INTEGER NOT NULL DEFAULT 0 CHECK (grade IN (0, 9, 10, 11)), -- 0 = bütün siniflər
  title_az       TEXT NOT NULL,
  description_az TEXT,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  is_published   INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_units_subject_order ON units(subject_id, is_published, sort_order);

CREATE TABLE IF NOT EXISTS topics (
  id                         TEXT PRIMARY KEY,
  unit_id                    TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  subject_id                 TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title_az                   TEXT NOT NULL,
  slug                       TEXT NOT NULL UNIQUE,
  summary_az                 TEXT,
  foundation_grade           INTEGER NOT NULL DEFAULT 9 CHECK (foundation_grade BETWEEN 5 AND 11), -- 5-8: Baza Körpüsü, 9-11: DİM əsas
  is_foundation_bridge       INTEGER NOT NULL DEFAULT 0 CHECK (is_foundation_bridge IN (0, 1)),
  prerequisite_topic_ids_json TEXT, -- məs: '["math_fractions","math_powers"]'
  difficulty                 INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 3),
  estimated_minutes          INTEGER NOT NULL DEFAULT 8,
  dim_frequency              INTEGER NOT NULL DEFAULT 2 CHECK (dim_frequency BETWEEN 1 AND 3), -- DİM imtahanında düşmə tezliyi
  is_free_preview            INTEGER NOT NULL DEFAULT 0,
  sort_order                 INTEGER NOT NULL DEFAULT 0,
  is_published               INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_topics_unit_order ON topics(unit_id, is_published, sort_order);
CREATE INDEX IF NOT EXISTS idx_topics_subject ON topics(subject_id, is_published);

CREATE TABLE IF NOT EXISTS lesson_cards (
  id                  TEXT PRIMARY KEY,
  topic_id            TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  card_type           TEXT NOT NULL CHECK (card_type IN ('concept', 'formula', 'example', 'tip', 'checkpoint')),
  title_az            TEXT NOT NULL,
  body_markdown       TEXT NOT NULL,
  latex_formulas_json TEXT, -- məs: '["x = \\frac{-b \\pm \\sqrt{D}}{2a}"]'
  checkpoint_json     TEXT, -- yalnız 'checkpoint' kartları üçün 1 sürətli yoxlama sualı
  media_r2_key        TEXT,
  audio_r2_key        TEXT,
  sort_order          INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_lesson_cards_topic ON lesson_cards(topic_id, sort_order);

-- -----------------------------------------------------------------------------
-- 3. DİM SUAL BAZASI (QAPALI, AÇIQ, UYĞUNLUQ, MƏTN / DİNLƏMƏ)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS passages (
  id               TEXT PRIMARY KEY,
  subject_id       TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  passage_type     TEXT NOT NULL CHECK (passage_type IN ('reading', 'listening', 'situation')),
  title_az         TEXT NOT NULL,
  content_markdown TEXT,
  audio_r2_key     TEXT, -- İngilis dili dinləmə faylı (Cloudflare R2)
  media_r2_key     TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS questions (
  id                    TEXT PRIMARY KEY,
  subject_id            TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  topic_id              TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  passage_id            TEXT REFERENCES passages(id) ON DELETE SET NULL,
  grade                 INTEGER NOT NULL DEFAULT 11 CHECK (grade IN (9, 10, 11)),
  exam_stage            TEXT NOT NULL DEFAULT 'buraxilis' CHECK (exam_stage IN ('buraxilis', 'blok')),
  question_type         TEXT NOT NULL CHECK (question_type IN ('mcq', 'open_numeric', 'open_multi', 'matching', 'open_structured')),
  difficulty            INTEGER NOT NULL DEFAULT 2 CHECK (difficulty BETWEEN 1 AND 3),
  is_diagnostic         INTEGER NOT NULL DEFAULT 0 CHECK (is_diagnostic IN (0, 1)),
  diagnostic_tier       INTEGER CHECK (diagnostic_tier IN (1, 2, 3) OR diagnostic_tier IS NULL), -- 1: 5-7 baza, 2: 8-9 orta, 3: 10-11 DİM
  prompt_markdown       TEXT NOT NULL,
  media_r2_key          TEXT,
  options_json          TEXT, -- MCQ və uyğunluq variantları JSON
  correct_answer_json   TEXT NOT NULL, -- məs: '{"key":"B"}' və ya '{"value":12.5,"tolerance":0.01}' və ya '{"pairs":{"1":"b","2":"d","3":"a"}}'
  solution_steps_json   TEXT NOT NULL, -- Əvvəlcədən hazırlanmış addım-addım həll (0 AZN AI xərci)
  distractor_notes_json TEXT,          -- Niyə digər variantlar səhvdir
  dim_points            REAL NOT NULL DEFAULT 1.0,
  is_verified           INTEGER NOT NULL DEFAULT 0, -- Müəllim/redaktor təsdiqi
  is_published          INTEGER NOT NULL DEFAULT 0,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_questions_topic_pub ON questions(topic_id, is_published, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_subject_stage ON questions(subject_id, exam_stage, is_published);
CREATE INDEX IF NOT EXISTS idx_questions_passage ON questions(passage_id);

-- -----------------------------------------------------------------------------
-- 4. SINAQLAR, TEST CƏHDLƏRİ, ZƏİF MÖVZU RADARI VƏ GÜNLÜK AKTİVLİK
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS exams (
  id               TEXT PRIMARY KEY,
  title_az         TEXT NOT NULL,
  exam_stage       TEXT NOT NULL CHECK (exam_stage IN ('buraxilis_9', 'buraxilis_11', 'blok')),
  exam_group       INTEGER CHECK (exam_group BETWEEN 1 AND 5 OR exam_group IS NULL),
  sub_group        TEXT CHECK (sub_group IN ('RK', 'RI', 'DT', 'TC') OR sub_group IS NULL),
  duration_minutes INTEGER NOT NULL DEFAULT 180,
  total_questions  INTEGER NOT NULL DEFAULT 85,
  is_free          INTEGER NOT NULL DEFAULT 0,
  is_published     INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS exam_questions (
  exam_id      TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  question_id  TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  subject_id   TEXT NOT NULL REFERENCES subjects(id),
  sort_order   INTEGER NOT NULL,
  point_weight REAL NOT NULL DEFAULT 1.0,
  PRIMARY KEY (exam_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_exam_questions_order ON exam_questions(exam_id, sort_order);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id             TEXT REFERENCES exams(id) ON DELETE SET NULL,
  mode                TEXT NOT NULL CHECK (mode IN ('diagnostic', 'topic_practice', 'daily_drill', 'mock_exam', 'weak_review')),
  status              TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  started_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  completed_at        TEXT,
  duration_seconds    INTEGER NOT NULL DEFAULT 0,
  correct_count       INTEGER NOT NULL DEFAULT 0,
  wrong_count         INTEGER NOT NULL DEFAULT 0,
  blank_count         INTEGER NOT NULL DEFAULT 0,
  dim_score_total     REAL,
  subject_scores_json TEXT, -- məs: '{"az_lang":78.5,"math":84.0,"english":72.0}'
  xp_earned           INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_attempts_user_recent ON exam_attempts(user_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS attempt_answers (
  id                 TEXT PRIMARY KEY,
  attempt_id         TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  user_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id        TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  topic_id           TEXT NOT NULL REFERENCES topics(id),
  user_answer_json   TEXT,
  is_correct         INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  used_ai_hint       INTEGER NOT NULL DEFAULT 0,
  answered_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt ON attempt_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_attempt_answers_user_topic ON attempt_answers(user_id, topic_id, is_correct);

-- Spaced Repetition (SM-2 Lite) + Zəif Mövzu Radarı
CREATE TABLE IF NOT EXISTS user_topic_mastery (
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id            TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  subject_id          TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  lesson_completed    INTEGER NOT NULL DEFAULT 0 CHECK (lesson_completed IN (0, 1)),
  cards_read_count    INTEGER NOT NULL DEFAULT 0,
  questions_attempted INTEGER NOT NULL DEFAULT 0,
  questions_correct   INTEGER NOT NULL DEFAULT 0,
  mastery_score       INTEGER NOT NULL DEFAULT 0 CHECK (mastery_score BETWEEN 0 AND 100),
  ease_factor         REAL NOT NULL DEFAULT 2.5,
  interval_days       INTEGER NOT NULL DEFAULT 1,
  next_review_at      TEXT,
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (user_id, topic_id)
);

CREATE INDEX IF NOT EXISTS idx_mastery_user_review ON user_topic_mastery(user_id, next_review_at);
CREATE INDEX IF NOT EXISTS idx_mastery_user_weak ON user_topic_mastery(user_id, mastery_score);

-- Gündəlik Statistika (Streak + Valideyn Hesabatı üçün sürətli oxuma)
CREATE TABLE IF NOT EXISTS daily_activity (
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_date     TEXT NOT NULL, -- YYYY-MM-DD (Asia/Baku)
  study_minutes     INTEGER NOT NULL DEFAULT 0,
  questions_solved  INTEGER NOT NULL DEFAULT 0,
  correct_answers   INTEGER NOT NULL DEFAULT 0,
  lessons_completed INTEGER NOT NULL DEFAULT 0,
  xp_earned         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, activity_date)
);

-- Fənn üzrə Adaptiv Diaqnostika Nəticəsi və Başlanğıc Səviyyəsi
CREATE TABLE IF NOT EXISTS user_subject_profiles (
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id           TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  diagnostic_completed INTEGER NOT NULL DEFAULT 0 CHECK (diagnostic_completed IN (0, 1)),
  diagnostic_score_pct INTEGER CHECK (diagnostic_score_pct BETWEEN 0 AND 100),
  placement_level      TEXT NOT NULL DEFAULT 'standard' CHECK (placement_level IN ('foundation', 'standard', 'advanced')),
  detected_gaps_json   TEXT, -- Diaqnostikada tapılan 5-8-ci sinif baza boşluqlarının topic_id siyahısı
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (user_id, subject_id)
);

-- -----------------------------------------------------------------------------
-- 5. AI REPETİTOR VƏ XƏRC NƏZARƏTİ (5 AZN MODELİNİN QORUYUCUSU)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ai_interactions (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id      TEXT REFERENCES questions(id) ON DELETE SET NULL,
  interaction_type TEXT NOT NULL CHECK (interaction_type IN ('hint', 'explain_mistake', 'photo_solve', 'concept_qa')),
  user_prompt      TEXT NOT NULL,
  media_r2_key     TEXT,
  ai_response      TEXT NOT NULL,
  model_used       TEXT NOT NULL,
  input_tokens     INTEGER NOT NULL DEFAULT 0,
  output_tokens    INTEGER NOT NULL DEFAULT 0,
  was_cached       INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_ai_interactions_user ON ai_interactions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_ai_daily_quota (
  user_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quota_date         TEXT NOT NULL, -- YYYY-MM-DD (Asia/Baku)
  text_queries_used  INTEGER NOT NULL DEFAULT 0,
  photo_queries_used INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, quota_date)
);

-- -----------------------------------------------------------------------------
-- 6. UNİVERSİTET VƏ İXTİSAS KEÇİD BALLARI (PROQNOZ ÜÇÜN)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS university_majors (
  id                  TEXT PRIMARY KEY,
  university_az       TEXT NOT NULL,
  major_az            TEXT NOT NULL,
  exam_group          INTEGER NOT NULL CHECK (exam_group BETWEEN 1 AND 5),
  sub_group           TEXT CHECK (sub_group IN ('RK', 'RI', 'DT', 'TC') OR sub_group IS NULL),
  tuition_type        TEXT NOT NULL CHECK (tuition_type IN ('state_funded', 'paid')),
  last_year_min_score REAL NOT NULL,
  academic_year       INTEGER NOT NULL DEFAULT 2026
);

CREATE INDEX IF NOT EXISTS idx_majors_group_score ON university_majors(exam_group, sub_group, last_year_min_score);

-- -----------------------------------------------------------------------------
-- 7. MÜDAXİLƏSİZ VALİDEYN NƏZARƏTİ & WHATSAPP AVTOMATİK BİLDİRİŞ SİSTEMİ
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS parent_links (
  id                      TEXT PRIMARY KEY,
  user_id                 TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  student_uid             TEXT NOT NULL UNIQUE, -- users.student_uid ilə 1:1 unikal əlaqə ('BL-48291')
  parent_name             TEXT NOT NULL,
  parent_phone_e164       TEXT NOT NULL, -- məs: '+994501234567'
  parent_whatsapp_id      TEXT,          -- Meta Cloud API təsdiqlənmiş wa_id
  parent_pin_hash         TEXT,          -- 4 rəqəmli Valideyn PIN-inin hash-i
  verification_method     TEXT NOT NULL DEFAULT 'whatsapp_otp' CHECK (verification_method IN ('whatsapp_inbound', 'whatsapp_otp', 'manual_admin')),
  verification_code_hash  TEXT,
  verification_expires_at TEXT,
  is_verified             INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  is_locked               INTEGER NOT NULL DEFAULT 0 CHECK (is_locked IN (0, 1)), -- 1 olduqda şagird redaktə/silmə edə bilməz!
  parent_portal_token     TEXT NOT NULL UNIQUE, -- Unikal valideyn paneli linki (biliklab.az/p/<token>)
  report_frequency        TEXT NOT NULL DEFAULT 'weekly' CHECK (report_frequency IN ('weekly', 'every_3_days', 'exam_only')),
  notify_inactivity_days  INTEGER NOT NULL DEFAULT 3, -- 0 = söndürülüb, 3 = 3 gün dərs etmədikdə xəbərdarlıq
  verified_at             TEXT,
  locked_at               TEXT,
  created_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_parent_links_phone ON parent_links(parent_phone_e164, is_verified);
CREATE INDEX IF NOT EXISTS idx_parent_links_cron ON parent_links(is_verified, is_locked, report_frequency);

-- Avtomatik WhatsApp bildiriş jurnalı (Cloudflare Cron Trigger)
CREATE TABLE IF NOT EXISTS parent_notifications_log (
  id                  TEXT PRIMARY KEY,
  parent_link_id      TEXT NOT NULL REFERENCES parent_links(id) ON DELETE CASCADE,
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel             TEXT NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'sms', 'email')),
  notification_type   TEXT NOT NULL CHECK (notification_type IN ('verification_otp', 'weekly_report', 'exam_result', 'inactivity_alert', 'change_request_otp')),
  payload_json        TEXT NOT NULL,
  delivery_status     TEXT NOT NULL DEFAULT 'queued' CHECK (delivery_status IN ('queued', 'sent', 'delivered', 'read', 'failed')),
  provider_message_id TEXT,
  error_message       TEXT,
  sent_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_parent_notif_link_recent ON parent_notifications_log(parent_link_id, sent_at DESC);

-- Valideyn məlumatlarını dəyişmə cəhdlərinin audit jurnalı (təhlükəsizlik)
CREATE TABLE IF NOT EXISTS parent_change_requests (
  id                TEXT PRIMARY KEY,
  parent_link_id    TEXT NOT NULL REFERENCES parent_links(id) ON DELETE CASCADE,
  requested_by      TEXT NOT NULL CHECK (requested_by IN ('student_app', 'parent_portal', 'admin')),
  action_type       TEXT NOT NULL CHECK (action_type IN ('change_phone', 'change_frequency', 'unlink')),
  new_value_json    TEXT,
  otp_code_hash     TEXT,
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved_by_parent', 'rejected', 'expired')),
  expires_at        TEXT NOT NULL,
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
