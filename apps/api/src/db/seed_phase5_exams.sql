-- =============================================================================
-- BilikLab - Phase 5 Mock Exams (#4 & #5)
-- Idempotent: INSERT OR IGNORE
-- Exam #4 uses Phase 4 questions (q_p4_math_*, q_p4_az_*, q_p4_en_*)
-- Exam #5 uses Phase 5 questions (q_p5_math_*, q_p5_az_*, q_p5_en_*)
-- =============================================================================

INSERT OR IGNORE INTO exams (
  id, title_az, exam_stage, exam_group, sub_group, duration_minutes, total_questions, is_free, is_published
) VALUES
  (
    'exam_buraxilis_11_mix4',
    'Buraxılış Sınağı #4',
    'buraxilis_11',
    NULL,
    NULL,
    180,
    15,
    1,
    1
  ),
  (
    'exam_buraxilis_11_mix5',
    'Buraxılış Sınağı #5',
    'buraxilis_11',
    NULL,
    NULL,
    180,
    15,
    0,
    1
  );

-- Buraxılış Sınağı #4: 5 Math (Functions, Sequences, Circles) + 5 Az (Orthography, Word Formation, Modifiers) + 5 En (Relative Clauses, Prepositions, Gerund/Infinitive)
INSERT OR IGNORE INTO exam_questions (exam_id, question_id, subject_id, sort_order, point_weight) VALUES
  ('exam_buraxilis_11_mix4', 'q_p4_math_01', 'math', 1, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_math_04', 'math', 2, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_math_07', 'math', 3, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_math_13', 'math', 4, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_math_16', 'math', 5, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_az_01', 'az_lang', 6, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_az_04', 'az_lang', 7, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_az_07', 'az_lang', 8, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_az_13', 'az_lang', 9, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_az_16', 'az_lang', 10, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_en_01', 'english', 11, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_en_04', 'english', 12, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_en_07', 'english', 13, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_en_13', 'english', 14, 1.0),
  ('exam_buraxilis_11_mix4', 'q_p4_en_16', 'english', 15, 1.0);

-- Buraxılış Sınağı #5 (Pro): 5 Math (Trig, Log, Prob) + 5 Az (Punctuation + Reading) + 5 En (Quantifiers + Reading)
INSERT OR IGNORE INTO exam_questions (exam_id, question_id, subject_id, sort_order, point_weight) VALUES
  ('exam_buraxilis_11_mix5', 'q_p5_math_01', 'math', 1, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_math_07', 'math', 2, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_math_10', 'math', 3, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_math_13', 'math', 4, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_math_16', 'math', 5, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_az_01', 'az_lang', 6, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_az_04', 'az_lang', 7, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_az_07', 'az_lang', 8, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_az_08', 'az_lang', 9, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_az_09', 'az_lang', 10, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_en_01', 'english', 11, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_en_04', 'english', 12, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_en_07', 'english', 13, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_en_08', 'english', 14, 1.0),
  ('exam_buraxilis_11_mix5', 'q_p5_en_09', 'english', 15, 1.0);
