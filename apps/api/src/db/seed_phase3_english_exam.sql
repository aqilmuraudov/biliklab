-- =============================================================================
-- BilikLab - Phase 3 English Topics, Lesson Cards, Questions & Mock Exam #3
-- (Idempotent: INSERT OR IGNORE)
-- =============================================================================
-- Execution order:
--   1) drizzle/0000_init.sql
--   2) src/db/seed.sql
--   3) src/db/seed_expansion.sql
--   4) src/db/seed_phase3_math_az.sql
--   5) src/db/seed_phase3_english_exam.sql (this file)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TOPICS (2 new published English topics under unit_en_reading_usage)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO topics (
  id, unit_id, subject_id, title_az, slug, summary_az, foundation_grade,
  is_foundation_bridge, prerequisite_topic_ids_json, difficulty,
  estimated_minutes, dim_frequency, is_free_preview, sort_order, is_published
) VALUES
  (
    'en_conditionals',
    'unit_en_reading_usage',
    'english',
    'Conditionals (Şərt budaq cümlələri)',
    'en-conditionals',
    'Zero, First, Second, Third Conditionals və unless bağlayıcısı ilə şərt cümlələri.',
    10,
    0,
    '["en_tenses"]',
    2,
    6,
    3,
    1,
    3,
    1
  ),
  (
    'en_reported_speech',
    'unit_en_reading_usage',
    'english',
    'Reported Speech (Vasitəli nitq)',
    'en-reported-speech',
    'Vasitəli nitqdə zamanların sürüşməsi, düz söz sırası, əvəzlik və zaman zərfi dəyişiklikləri.',
    11,
    0,
    '["en_tenses"]',
    2,
    6,
    3,
    1,
    4,
    1
  );

-- -----------------------------------------------------------------------------
-- 2. LESSON CARDS (8 short cards: 4 per topic -> concept, tip, example, checkpoint)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (
  id, topic_id, card_type, title_az, body_markdown,
  latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order
) VALUES
  -- Topic 1: en_conditionals
  (
    'card_en_cond_01_concept',
    'en_conditionals',
    'concept',
    'Şərt cümlələrinin 4 əsas növü',
    '- **Zero (0):** *If + Present Simple, Present Simple* (ümumi faktlar)\n- **First (1):** *If + Present Simple, will + V1* (real gələcək)\n- **Second (2):** *If + Past Simple, would + V1* (xəyali indiki)\n- **Third (3):** *If + Past Perfect, would have + V3* (keçmiş peşmanlıq)',
    '["If + V1, will + V1 (Type 1)","If + V2/were, would + V1 (Type 2)","If + had V3, would have V3 (Type 3)"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_en_cond_02_tip',
    'en_conditionals',
    'tip',
    'DİM tələsi: If-dən sonra will olmaz',
    '- **If, unless, when, as soon as** hissəsində *will / would* işlənmir.\n- **Type 2**-də bütün şəxslərlə *was* yerinə **were** üstündür: *If I were you...*\n- **Unless** = *if ... not*; cümlədə ikinci inkar (*don''t / won''t*) işlətmə.',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_en_cond_03_example',
    'en_conditionals',
    'example',
    'DİM tipli nümunə: Type 1, 2 və 3',
    '**1.** *If it **rains**, we **will stay** at home.* (Type 1)\n**2.** *If she **had** time, she **would learn** Spanish.* (Type 2)\n**3.** *If he **had studied**, he **would have passed**.* (Type 3)',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_en_cond_04_checkpoint',
    'en_conditionals',
    'checkpoint',
    'Sürətli yoxlama: Conditionals',
    'Düzgün şərt formasını seç:',
    '[]',
    '{"prompt":"If I ... his phone number, I would call him right now.","options":[{"key":"A","text":"know"},{"key":"B","text":"knew"},{"key":"C","text":"will know"},{"key":"D","text":"had known"}],"correctKey":"B","explanationAz":"Baş cümlədə \"would call\" (Type 2) olduğu üçün if hissəsində Past Simple (knew) işlənir."}',
    NULL,
    NULL,
    4
  ),

  -- Topic 2: en_reported_speech
  (
    'card_en_rep_01_concept',
    'en_reported_speech',
    'concept',
    'Vasitəli nitqdə zamanların sürüşməsi',
    'Baş fel keçmişdə (*said, told*) olduqda zaman bir addım geriyə gedir:\n- *Present Simple* -> *Past Simple*\n- *Present Continuous* -> *Past Continuous*\n- *Past Simple / Present Perfect* -> *Past Perfect*\n- *will / can / may* -> *would / could / might*',
    '["say (+ to + şəxs) / tell + şəxs","Present -> Past -> Past Perfect"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_en_rep_02_tip',
    'en_reported_speech',
    'tip',
    'Söz sırası və zaman zərfləri',
    '- **Sual cümləsində** düz söz sırası olur: *He asked where I lived* (*did I live* səhvdir).\n- **Ümumi suallar** *if / whether* ilə bağlanır.\n- Zərflər dəyişir: *now -> then*, *tomorrow -> the next day*, *yesterday -> the day before*.',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_en_rep_03_example',
    'en_reported_speech',
    'example',
    'DİM tipli nümunə: nəqli və sual',
    '- *Ali said: "I am tired today."*\n  -> *Ali said that he **was** tired **that day**.*\n- *She asked: "Do you speak French?"*\n  -> *She asked **if I spoke** French.*\n- *He said: "Open the door!"*\n  -> *He told me **to open** the door.*',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_en_rep_04_checkpoint',
    'en_reported_speech',
    'checkpoint',
    'Sürətli yoxlama: Reported Speech',
    'Düzgün vasitəli nitq formasını seç:',
    '[]',
    '{"prompt":"The teacher asked me where ... .","options":[{"key":"A","text":"did I live"},{"key":"B","text":"do I live"},{"key":"C","text":"I lived"},{"key":"D","text":"was I living"}],"correctKey":"C","explanationAz":"Vasitəli sualda düz söz sırası (mübtəda + xəbər) işlənir və zaman Past Simple olur: where I lived."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3. QUESTIONS (10 verified DİM Buraxılış MCQ questions: q_p3_en_01 .. q_p3_en_10)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO questions (
  id, subject_id, topic_id, passage_id, grade, exam_stage, question_type, difficulty,
  is_diagnostic, diagnostic_tier, prompt_markdown, media_r2_key, options_json,
  correct_answer_json, solution_steps_json, distractor_notes_json, dim_points, is_verified, is_published
) VALUES
  -- en_conditionals (5 questions)
  (
    'q_p3_en_01',
    'english',
    'en_conditionals',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*If she ... hard, she will pass the entrance exam.*',
    NULL,
    '[{"key":"A","text":"studies"},{"key":"B","text":"will study"},{"key":"C","text":"studied"},{"key":"D","text":"would study"},{"key":"E","text":"had studied"}]',
    '{"key":"A"}',
    '["Baş cümlədə \"will pass\" olduğu üçün bu, real gələcəyi bildirən Type 1 şərt cümləsidir.","Type 1 quruluşu: If + Present Simple, will + V1.","\"If\" budaq cümləsində \"will\" işlənməz; 3-cü şəxs təkdə düzgün forma \"studies\"-dir."]',
    '{"B":"\"if\" budaq cümləsində gələcək zaman (will) işlənmir.","C":"Past Simple (Type 2) baş cümlədə \"would pass\" tələb edərdi.","D":"\"would\" ifadəsi \"if\" budaq cümləsində işlənmir.","E":"Past Perfect (Type 3) baş cümlədə \"would have passed\" tələb edərdi."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_02',
    'english',
    'en_conditionals',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*If I ... you, I would apologize to him immediately.*',
    NULL,
    '[{"key":"A","text":"am"},{"key":"B","text":"will be"},{"key":"C","text":"were"},{"key":"D","text":"had been"},{"key":"E","text":"would be"}]',
    '{"key":"C"}',
    '["Baş cümlədə \"would apologize\" var, yəni bu, xəyali indiki vəziyyəti bildirən Type 2 şərt cümləsidir.","Type 2-də \"if\" hissəsində Past Simple işlənir və bütün şəxslərlə \"were\" forması istifadə olunur.","Düzgün ifadə: If I were you."]',
    '{"A":"\"am\" Present Simple-dır, \"would apologize\" ilə uzlaşmır.","B":"\"if\" hissəsində \"will\" işlənmir.","D":"Past Perfect (Type 3) baş cümlədə \"would have apologized\" tələb edərdi.","E":"\"would\" ifadəsi \"if\" budaq cümləsində işlənmir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_03',
    'english',
    'en_conditionals',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*They ... the train if they had arrived at the station ten minutes earlier.*',
    NULL,
    '[{"key":"A","text":"will catch"},{"key":"B","text":"would catch"},{"key":"C","text":"caught"},{"key":"D","text":"would have caught"},{"key":"E","text":"had caught"}]',
    '{"key":"D"}',
    '["\"if\" budaq cümləsində Past Perfect (\"had arrived\") işlənib.","Bu, keçmişdə baş verməmiş şərti bildirən Type 3 cümləsidir.","Type 3 baş cümlə düsturu: would have + V3 (would have caught)."]',
    '{"A":"\"will catch\" Type 1 baş cümləsidir.","B":"\"would catch\" Type 2 üçündür, lakin \"had arrived\" Type 3 göstəricisidir.","C":"Past Simple burada baş cümlə quruluşuna uyğun deyil.","E":"\"had caught\" yalnız \"if\" tərəfində ola bilərdi, baş cümlədə deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_04',
    'english',
    'en_conditionals',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*We will miss the flight unless we ... a taxi right now.*',
    NULL,
    '[{"key":"A","text":"don''t take"},{"key":"B","text":"won''t take"},{"key":"C","text":"take"},{"key":"D","text":"will take"},{"key":"E","text":"took"}]',
    '{"key":"C"}',
    '["\"unless\" bağlayıcısı \"if ... not\" mənasını daşıyır, ona görə özündən sonra təsdiq fel tələb edir.","Baş cümlə gələcək zamanda (\"will miss\") olduğu üçün Type 1 qaydasına əsasən \"unless\" hissəsində Present Simple işlənir.","Düzgün forma təsdiq Present Simple olan \"take\"-dir."]',
    '{"A":"\"unless\" artıq inkardır, \"don''t take\" ikiqat inkar yaradır.","B":"\"unless\" hissəsində həm inkar, həm də \"will\" işlənmir.","D":"\"unless\" budaq cümləsində \"will\" işlənmir.","E":"Past Simple (\"took\") \"will miss\" ilə uzlaşmır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_05',
    'english',
    'en_conditionals',
    NULL,
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*If you heat ice to 0°C, it ... .*',
    NULL,
    '[{"key":"A","text":"melted"},{"key":"B","text":"melts"},{"key":"C","text":"would melt"},{"key":"D","text":"had melted"},{"key":"E","text":"is melting"}]',
    '{"key":"B"}',
    '["Cümlə dəyişməz təbiət qanununu (ümumi faktı) ifadə edir.","Ümumi faktlar üçün Zero Conditional işlənir: If + Present Simple, Present Simple.","Subyekt \"it\" olduğu üçün düzgün forma \"melts\"-dir."]',
    '{"A":"Past Simple ümumi elmi faktı bildirmir.","C":"\"would melt\" xəyali şərt (Type 2) üçündür, \"if\" hissəsində isə Present Simple (\"heat\") var.","D":"Past Perfect burada uyğun deyil.","E":"\"is melting\" yalnız hazırda davam edən tək hadisəni bildirir."}',
    1.0,
    1,
    1
  ),

  -- en_reported_speech (5 questions)
  (
    'q_p3_en_06',
    'english',
    'en_reported_speech',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct reported sentence:\n*Samir said: "I am reading a very interesting novel now."*\nSamir said that ... .',
    NULL,
    '[{"key":"A","text":"he is reading a very interesting novel now"},{"key":"B","text":"he was reading a very interesting novel then"},{"key":"C","text":"I was reading a very interesting novel then"},{"key":"D","text":"he had read a very interesting novel now"},{"key":"E","text":"was he reading a very interesting novel then"}]',
    '{"key":"B"}',
    '["Baş fel \"said\" keçmişdə olduğu üçün zaman sürüşməsi baş verir: Present Continuous (am reading) -> Past Continuous (was reading).","\"I\" əvəzliyi danışana görə \"he\" olur.","Zaman zərfi \"now\" vasitəli nitqdə \"then\" sözünə çevrilir."]',
    '{"A":"Zaman (is reading) və zərf (now) dəyişdirilməyib.","C":"\"I\" əvəzliyi \"he\" ilə əvəz olunmalı idi.","D":"Zaman səhv seçilib və \"now\" dəyişdirilməyib.","E":"Nəqli cümlədə sual söz sırası (was he) işlənmir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_07',
    'english',
    'en_reported_speech',
    NULL,
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*The tourist asked the policeman where ... .*',
    NULL,
    '[{"key":"A","text":"was the nearest metro station"},{"key":"B","text":"is the nearest metro station"},{"key":"C","text":"the nearest metro station was"},{"key":"D","text":"the nearest metro station is"},{"key":"E","text":"had the nearest metro station been"}]',
    '{"key":"C"}',
    '["Vasitəli sualda sual işarəsi və inversiya olmur: söz sırası \"mübtəda + xəbər\" şəklində qurulur.","Baş fel \"asked\" keçmiş zamanda olduğu üçün xəbər \"was\" olmalıdır.","Düzgün variant: where the nearest metro station was."]',
    '{"A":"Köməkçi fel mübtədadan əvvələ keçib (sual söz sırası səhvdir).","B":"Həm söz sırası səhvdir, həm də zaman indiki qalıb.","D":"Baş fel keçmişdə olduğu halda \"is\" işlənib.","E":"Həm söz sırası pozulub, həm də zaman lazımsız yerə Past Perfect edilib."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_08',
    'english',
    'en_reported_speech',
    NULL,
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct reported question:\n*Leyla asked me: "Have you finished your project?"*\nLeyla asked me ... .',
    NULL,
    '[{"key":"A","text":"if I had finished my project"},{"key":"B","text":"if had I finished my project"},{"key":"C","text":"that I had finished my project"},{"key":"D","text":"if I have finished my project"},{"key":"E","text":"whether did I finish my project"}]',
    '{"key":"A"}',
    '["Ümumi sual (yes/no question) vasitəli nitqdə \"if\" və ya \"whether\" ilə bağlanır.","Söz sırası düz olur (I had finished), \"your\" isə \"my\" olur.","Present Perfect (have finished) baş fel keçmişdə olduğu üçün Past Perfect (had finished) zamanına keçir."]',
    '{"B":"\"if\"-dən sonra inversiya (had I) yanlışdır.","C":"Sual cümləsi \"that\" bağlayıcısı ilə verilmir.","D":"Present Perfect keçmiş zamana (Past Perfect) sürüşdürülməyib.","E":"Vasitəli sualda \"did\" köməkçi feli və inversiya işlənmir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_09',
    'english',
    'en_reported_speech',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct reported command:\n*The doctor said to the patient: "Don''t eat salty food."*\nThe doctor told the patient ... .',
    NULL,
    '[{"key":"A","text":"don''t eat salty food"},{"key":"B","text":"not eat salty food"},{"key":"C","text":"to not eating salty food"},{"key":"D","text":"not to eat salty food"},{"key":"E","text":"didn''t eat salty food"}]',
    '{"key":"D"}',
    '["İnkar əmr cümləsi vasitəli nitqdə \"told + tamamlıq + not to + V1\" quruluşu ilə verilir.","\"Don''t eat\" ifadəsi \"not to eat\" şəklinə düşür.","Düzgün cümlə: The doctor told the patient not to eat salty food."]',
    '{"A":"Vasitəli əmrdə \"don''t\" işlənmir, məsdər (to) lazımdır.","B":"\"to\" hissəciyi buraxılıb.","C":"\"to\"-dan sonra -ing forması (eating) gələ bilməz.","E":"Əmr cümləsi \"didn''t + V1\" formasına çevrilmir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_en_10',
    'english',
    'en_reported_speech',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct reported sentence:\n*Nigar said: "I will send you the files tomorrow."*\nNigar said that she ... .',
    NULL,
    '[{"key":"A","text":"will send me the files tomorrow"},{"key":"B","text":"would send me the files the next day"},{"key":"C","text":"would sent me the files the next day"},{"key":"D","text":"would send you the files the previous day"},{"key":"E","text":"sent me the files tomorrow"}]',
    '{"key":"B"}',
    '["\"will\" modalı baş fel keçmişdə olduğu üçün \"would\" formasını alır (would + V1 = would send).","\"you\" obyekt əvəzliyi \"me\" olur, \"tomorrow\" isə \"the next day\" ifadəsinə çevrilir.","Bütün qaydalara uyğun yeganə variant B-dir."]',
    '{"A":"\"will\" və \"tomorrow\" vasitəli nitqə uyğun dəyişdirilməyib.","C":"\"would\"-dan sonra felin kök forması (send) gəlməlidir, \"sent\" yox.","D":"\"the previous day\" sözü \"yesterday\" üçündür, \"tomorrow\" üçün deyil.","E":"\"will send\" Past Simple (\"sent\") olmur və \"tomorrow\" dəyişməyib."}',
    1.0,
    1,
    1
  );

-- -----------------------------------------------------------------------------
-- 4. MOCK EXAM #3 & QUESTION LINKS (15 questions: 5 Math, 5 Az Lang, 5 English)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO exams (
  id, title_az, exam_stage, exam_group, sub_group, duration_minutes, total_questions, is_free, is_published
) VALUES (
  'exam_buraxilis_11_mix3',
  'Buraxılış Sınağı #3',
  'buraxilis_11',
  NULL,
  NULL,
  180,
  15,
  1,
  1
);

INSERT OR IGNORE INTO exam_questions (exam_id, question_id, subject_id, sort_order, point_weight) VALUES
  -- Math (1..5)
  ('exam_buraxilis_11_mix3', 'q_p3_math_01', 'math', 1, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_math_02', 'math', 2, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_math_03', 'math', 3, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_math_04', 'math', 4, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_math_05', 'math', 5, 1.0),
  -- Az Lang (6..10)
  ('exam_buraxilis_11_mix3', 'q_p3_az_01', 'az_lang', 6, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_az_02', 'az_lang', 7, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_az_03', 'az_lang', 8, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_az_04', 'az_lang', 9, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_az_05', 'az_lang', 10, 1.0),
  -- English (11..15)
  ('exam_buraxilis_11_mix3', 'q_p3_en_01', 'english', 11, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_en_02', 'english', 12, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_en_03', 'english', 13, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_en_04', 'english', 14, 1.0),
  ('exam_buraxilis_11_mix3', 'q_p3_en_05', 'english', 15, 1.0);
