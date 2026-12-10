-- =============================================================================
-- BilikLab - Phase 4 English Expansion (Relative Clauses, Prepositions,
-- Gerund & Infinitive) + Tusi verified knowledge pack v2
-- (Idempotent: INSERT OR IGNORE / INSERT OR REPLACE)
-- =============================================================================
-- Execution order:
--   1) drizzle/0000_init.sql .. drizzle/0006_tusi_runtime_settings.sql
--   2) src/db/seed.sql
--   3) src/db/seed_expansion.sql
--   4) src/db/seed_phase3_math_az.sql
--   5) src/db/seed_phase3_english_exam.sql
--   6) src/db/seed_knowledge_dim_v1.sql
--   7) src/db/seed_phase4_en.sql (this file)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TOPICS (3 new published English topics)
--    unit_en_reading_usage: sort_order 5 and 6
--    unit_en_grammar_core : sort_order 3
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO topics (
  id, unit_id, subject_id, title_az, slug, summary_az, foundation_grade,
  is_foundation_bridge, prerequisite_topic_ids_json, difficulty,
  estimated_minutes, dim_frequency, is_free_preview, sort_order, is_published
) VALUES
  (
    'en_relative_clauses',
    'unit_en_reading_usage',
    'english',
    'Relative Clauses (who, which, that, whose)',
    'en-relative-clauses',
    'Nisbi budaq cümlələr: who, which, that, whose, whom, where və vergüllə ayrılan təyin cümlələri.',
    10,
    0,
    '["en_tenses"]',
    3,
    7,
    3,
    0,
    5,
    1
  ),
  (
    'en_prepositions',
    'unit_en_grammar_core',
    'english',
    'Prepositions (in, on, at, by, for, since)',
    'en-prepositions',
    'Sözönülər: yer və zaman üçün in, on, at; since və for fərqi; by, for, at sabit ifadələri.',
    9,
    0,
    '["en_articles_pronouns"]',
    2,
    6,
    3,
    1,
    3,
    1
  ),
  (
    'en_gerund_infinitive',
    'unit_en_reading_usage',
    'english',
    'Gerund & Infinitive (-ing vs to + V1)',
    'en-gerund-infinitive',
    'Gerund (-ing) və məsdərin (to + V1) işlənmə qaydaları, mənası dəyişən fellər və DİM tələləri.',
    10,
    0,
    '["en_tenses"]',
    3,
    7,
    3,
    0,
    6,
    1
  );

-- -----------------------------------------------------------------------------
-- 2. LESSON CARDS (12 short cards: 4 per topic -> concept, tip, example, checkpoint)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (
  id, topic_id, card_type, title_az, body_markdown,
  latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order
) VALUES
  -- Topic 1: en_relative_clauses
  (
    'card_rel_01',
    'en_relative_clauses',
    'concept',
    'Nisbi əvəzliklər: who, which, that, whose',
    '- **who** -> şəxs üçün: *The man **who** called you is my uncle.*\n- **which** -> əşya, heyvan, hadisə üçün: *The film **which** we watched was boring.*\n- **that** -> həm şəxs, həm əşya (müəyyənedici cümlədə): *The book **that** I need is here.*\n- **whose** -> yiyəlik: *The girl **whose** bag was stolen is my sister.*',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_rel_02',
    'en_relative_clauses',
    'tip',
    'DİM tələsi: vergül, that və prepozisiya',
    '- Müəyyənedici (defining) cümlədə vergül olmur: *The student **who** won the prize is from Baku.*\n- Qeyri-müəyyənedici (non-defining) cümlədə vergül var və **that** işlənmir: *My brother, **who** lives in Ganja, is a teacher.*\n- Prepozisiyadan sonra yalnız **whom / which**: *the man **to whom** I spoke*, *the house **in which** we live*.',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_rel_03',
    'en_relative_clauses',
    'example',
    'DİM tipli nümunə: yer, yiyəlik və vergüllü cümlə',
    '**1.** *This is the village **where** my grandparents live.* (yer)\n**2.** *She is the singer **whose** songs are popular.* (yiyəlik)\n**3.** *The car, **which** is very old, still runs perfectly.* (vergüllü cümlə, that olmaz)',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_rel_04',
    'en_relative_clauses',
    'checkpoint',
    'Sürətli yoxlama: Relative Clauses',
    'Düzgün nisbi əvəzliyi seç:',
    '[]',
    '{"prompt":"The woman ... bag was stolen is my aunt.","options":[{"key":"A","text":"who"},{"key":"B","text":"which"},{"key":"C","text":"whose"},{"key":"D","text":"whom"}],"correctKey":"C","explanationAz":"Boşluqdan sonra \"bag\" ismi gəlir, yəni yiyəlik əlaqəsi var. Yiyəlik bildirən nisbi əvəzlik \"whose\"-dir: the woman whose bag was stolen."}',
    NULL,
    NULL,
    4
  ),

  -- Topic 2: en_prepositions
  (
    'card_prep_01',
    'en_prepositions',
    'concept',
    'in, on, at: yer və zaman',
    '- **at** -> dəqiq nöqtə və saat: *at nine o''clock*, *at the bus stop*\n- **on** -> səth, həftə günü, tarix: *on the table*, *on Monday*, *on 5 May*\n- **in** -> böyük məkan, ay, il, günün hissəsi: *in Baku*, *in May*, *in 2024*, *in the morning*',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_prep_02',
    'en_prepositions',
    'tip',
    'since, for, by: DİM-də tez düşən fərqlər',
    '- **since** + başlanğıc nöqtə: *since 2019*, *since Monday*\n- **for** + müddət: *for two hours*, *for three years*\n- **by** -> vasitə (*by bus, by car*) və son tarix (*by Friday* = ən geci cümə)\n- Sabit ifadələri birlikdə yadda saxla: *at the weekend*, *in the morning*, *on Sunday*.',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_prep_03',
    'en_prepositions',
    'example',
    'İfadələr feldən sonra birlikdə öyrənilir',
    '- *be good **at***: *She is good **at** maths.*\n- *be responsible **for***: *He is responsible **for** the project.*\n- *depend **on***: *It depends **on** the weather.*\n- *look forward **to***: *I look forward **to** hearing from you.* (to-dan sonra gerund)',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_prep_04',
    'en_prepositions',
    'checkpoint',
    'Sürətli yoxlama: Prepositions',
    'Düzgün sözönünü seç:',
    '[]',
    '{"prompt":"She has been working in this company ... 2018.","options":[{"key":"A","text":"for"},{"key":"B","text":"since"},{"key":"C","text":"during"},{"key":"D","text":"at"}],"correctKey":"B","explanationAz":"2018 başlanğıc nöqtəsidir, müddət deyil. Başlanğıc nöqtə ilə \"since\" işlənir; \"for\" isə müddətlə gəlir (for six years)."}',
    NULL,
    NULL,
    4
  ),

  -- Topic 3: en_gerund_infinitive
  (
    'card_ger_01',
    'en_gerund_infinitive',
    'concept',
    'Gerund (-ing) nə vaxt işlənir?',
    '- Feili isim kimi mübtəda olur: *Reading is useful.*\n- Prepozisiyadan sonra həmişə gerund: *good at drawing*, *interested in learning*\n- Bu fellərdən sonra gerund: **enjoy, suggest, avoid, finish, mind, keep, practise** -> *I enjoy **listening** to music.*',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_ger_02',
    'en_gerund_infinitive',
    'tip',
    'Infinitive (to + V1) və mənası dəyişən fellər',
    '- **want, need, decide, hope, promise, refuse, plan** -> to + V1: *She decided **to study** medicine.*\n- *stop **to do*** = dayanıb nəyisə etmək (məqsəd); *stop **doing*** = etdiyi işi dayandırmaq\n- *remember **to do*** = yadda saxla ki, et; *remember **doing*** = keçmişdə etdiyini xatırlamaq\n- Modal fellərdən sonra **to** olmur: *must go*, *can swim*',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_ger_03',
    'en_gerund_infinitive',
    'example',
    'DİM tipli nümunə: -ing və to + V1',
    '**1.** *They suggested **taking** a taxi.* (suggest + gerund)\n**2.** *My parents made me **clean** my room.* (make + yalın məsdər)\n**3.** *She is used to **getting** up early.* (be used to + gerund)\n**4.** *He wants **to become** an engineer.* (want + to V1)',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_ger_04',
    'en_gerund_infinitive',
    'checkpoint',
    'Sürətli yoxlama: Gerund & Infinitive',
    'Düzgün formanı seç:',
    '[]',
    '{"prompt":"We are looking forward to ... you next summer.","options":[{"key":"A","text":"see"},{"key":"B","text":"seeing"},{"key":"C","text":"saw"},{"key":"D","text":"be seeing"}],"correctKey":"B","explanationAz":"\"look forward to\" ifadəsindəki \"to\" prepozisiyadır, məsdər hissəciyi deyil. Prepozisiyadan sonra gerund gəlir: looking forward to seeing."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3. QUESTIONS (18 verified DİM Buraxılış MCQ: q_p4_en_01 .. q_p4_en_18)
--    6 per topic: 2 easy (difficulty 1), 2 medium (2), 2 hard (3)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO questions (
  id, subject_id, topic_id, passage_id, grade, exam_stage, question_type, difficulty,
  is_diagnostic, diagnostic_tier, prompt_markdown, media_r2_key, options_json,
  correct_answer_json, solution_steps_json, distractor_notes_json, dim_points, is_verified, is_published
) VALUES
  -- en_relative_clauses
  (
    'q_p4_en_01',
    'english',
    'en_relative_clauses',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*The woman ... lives next door is a doctor.*',
    NULL,
    '[{"key":"A","text":"who"},{"key":"B","text":"which"},{"key":"C","text":"whose"},{"key":"D","text":"where"},{"key":"E","text":"when"}]',
    '{"key":"A"}',
    '["Budaq cümlənin təyin etdiyi isim \"the woman\" yəni şəxsdir.", "Şəxsi bildirən nisbi əvəzlik \"who\"-dur.", "Düzgün cümlə: The woman who lives next door is a doctor."]',
    '{"B":"\"which\" əşya və heyvanlar üçün işlənir.","C":"\"whose\" yiyəlik bildirir və özündən sonra isim tələb edir (whose bag).","D":"\"where\" yer bildirir, burada isə şəxs təyin olunur.","E":"\"when\" zaman bildirir, cümlədə zaman mənası yoxdur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_02',
    'english',
    'en_relative_clauses',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*This is the book ... I bought last week.*',
    NULL,
    '[{"key":"A","text":"who"},{"key":"B","text":"whose"},{"key":"C","text":"which"},{"key":"D","text":"where"},{"key":"E","text":"whom"}]',
    '{"key":"C"}',
    '["Təyin olunan isim \"the book\" əşyadır.", "Əşyanı bildirən nisbi əvəzlik \"which\"-dir.", "Düzgün cümlə: This is the book which I bought last week."]',
    '{"A":"\"who\" yalnız şəxslər üçün işlənir.","B":"\"whose\" yiyəlik bildirir və sonra isim tələb edir.","D":"\"where\" yer bildirir, burada yer yoxdur.","E":"\"whom\" şəxsin obyekt halıdır, əşya üçün işlənmir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_03',
    'english',
    'en_relative_clauses',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*The students ... names are on the list must come at nine o''clock.*',
    NULL,
    '[{"key":"A","text":"who"},{"key":"B","text":"which"},{"key":"C","text":"whose"},{"key":"D","text":"that"},{"key":"E","text":"whom"}]',
    '{"key":"C"}',
    '["Boşluqdan sonra \"names\" ismi gəlir, yəni yiyəlik əlaqəsi var.", "Yiyəlik bildirən nisbi əvəzlik \"whose\"-dir.", "Düzgün cümlə: The students whose names are on the list must come at nine."]',
    '{"A":"\"who\"-dan sonra fel gələrdi (who are on the list).","B":"\"which\" əşya üçündür və yiyəlik bildirmir.","D":"\"that\" yiyəlik mənası vermir.","E":"\"whom\" obyekt halıdır, yiyəlik deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_04',
    'english',
    'en_relative_clauses',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*This is the town ... my grandparents were born.*',
    NULL,
    '[{"key":"A","text":"which"},{"key":"B","text":"that"},{"key":"C","text":"where"},{"key":"D","text":"when"},{"key":"E","text":"who"}]',
    '{"key":"C"}',
    '["Boşluqdan sonra tam cümlə (my grandparents were born) gəlir, yəni yer zərfliyi lazımdır.", "Yer bildirən nisbi əvəzlik \"where\"-dir (= in which).", "Düzgün cümlə: This is the town where my grandparents were born."]',
    '{"A":"\"which\" prepozisiya olmadan yer bildirmir (in which olmalı idi).","B":"\"that\" yer mənası vermir.","D":"\"when\" zaman üçündür.","E":"\"who\" şəxs üçündür, burada yer təyin olunur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_05',
    'english',
    'en_relative_clauses',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*This is the best film ... I have ever seen.*',
    NULL,
    '[{"key":"A","text":"that"},{"key":"B","text":"who"},{"key":"C","text":"whose"},{"key":"D","text":"where"},{"key":"E","text":"whom"}]',
    '{"key":"A"}',
    '["\"the best\" superlativdir və superlativdən sonra nisbi əvəzlik kimi \"that\" işlənir.", "Cümlədə obyekt buraxılıb: I have ever seen (it).", "Düzgün cümlə: This is the best film that I have ever seen."]',
    '{"B":"\"who\" yalnız şəxslər üçün işlənir, film isə əşyadır.","C":"\"whose\" yiyəlik bildirir və sonra isim tələb edir.","D":"\"where\" yer bildirir.","E":"\"whom\" şəxslərin obyekt halıdır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_06',
    'english',
    'en_relative_clauses',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*I have two brothers, both of ... work in Baku.*',
    NULL,
    '[{"key":"A","text":"who"},{"key":"B","text":"whom"},{"key":"C","text":"which"},{"key":"D","text":"that"},{"key":"E","text":"whose"}]',
    '{"key":"B"}',
    '["\"both of\" prepozisiyasından sonra şəxs üçün obyekt halı tələb olunur.", "Şəxsin obyekt halı \"whom\"-dur: both of whom.", "Cümlə vergüllə ayrılan qeyri-müəyyənedici cümlədir, ona görə \"that\" işlənmir."]',
    '{"A":"Prepozisiyadan sonra obyekt halı (whom) lazımdır, \"who\" yox.","C":"\"which\" əşyalar üçündür, burada şəxslərdən danışılır.","D":"\"that\" prepozisiyadan sonra və vergüllü cümlədə işlənmir.","E":"\"whose\" yiyəlik bildirir, burada isə xəbər fel (work) tələb olunur."}',
    1.0,
    1,
    1
  ),

  -- en_prepositions
  (
    'q_p4_en_07',
    'english',
    'en_prepositions',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*We usually travel to school ... bus.*',
    NULL,
    '[{"key":"A","text":"by"},{"key":"B","text":"on"},{"key":"C","text":"in"},{"key":"D","text":"with"},{"key":"E","text":"at"}]',
    '{"key":"A"}',
    '["Nəqliyyat vasitəsi \"by\" sözönüsü ilə ifadə olunur: by bus, by car, by train.", "Bu ifadədə artikl işlənmir: by bus (by the bus deyil).", "Düzgün cümlə: We usually travel to school by bus."]',
    '{"B":"\"on\" yalnız \"on foot\" istisnasında işlənir.","C":"\"in the bus\" konkret avtobusu bildirir, ümumi vasitə mənası vermir.","D":"\"with\" vasitə mənasını bu quruluşda vermir.","E":"\"at\" yer nöqtəsi üçün işlənir (at the bus stop)."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_08',
    'english',
    'en_prepositions',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*She has been studying English ... 2019.*',
    NULL,
    '[{"key":"A","text":"for"},{"key":"B","text":"since"},{"key":"C","text":"during"},{"key":"D","text":"from"},{"key":"E","text":"at"}]',
    '{"key":"B"}',
    '["2019 başlanğıc nöqtəsidir, müddət deyil.", "Başlanğıc nöqtə ilə \"since\" işlənir; müddətlə isə \"for\" (for six years).", "Düzgün cümlə: She has been studying English since 2019."]',
    '{"A":"\"for\" müddət tələb edir (for six years), il ilə işlənməz.","C":"\"during\" müəyyən dövr içində baş verən hadisə üçündür.","D":"\"from\" adətən \"from ... to ...\" quruluşunda işlənir.","E":"\"at\" saat və dəqiq nöqtə üçündür."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_09',
    'english',
    'en_prepositions',
    NULL,
    9,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*The meeting starts ... Monday morning at nine.*',
    NULL,
    '[{"key":"A","text":"in"},{"key":"B","text":"at"},{"key":"C","text":"on"},{"key":"D","text":"by"},{"key":"E","text":"for"}]',
    '{"key":"C"}',
    '["Həftə günləri və tarixlər \"on\" sözönüsü ilə işlənir: on Monday.", "Günün hissəsi təkbaşına \"in the morning\" olur, lakin \"Monday morning\" birlikdə \"on\" tələb edir.", "Düzgün cümlə: The meeting starts on Monday morning at nine."]',
    '{"A":"\"in\" yalnız gün göstərilmədikdə işlənir (in the morning).","B":"\"at\" saat üçündür (at nine), həftə günü üçün deyil.","D":"\"by\" son tarix mənası verir (by Monday).","E":"\"for\" müddət bildirir (for two hours)."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_10',
    'english',
    'en_prepositions',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*My brother is very good ... solving difficult problems.*',
    NULL,
    '[{"key":"A","text":"in"},{"key":"B","text":"on"},{"key":"C","text":"at"},{"key":"D","text":"for"},{"key":"E","text":"with"}]',
    '{"key":"C"}',
    '["\"be good at\" sabit ifadəsidir və nəyisə yaxşı bacarmaq mənasını verir.", "\"at\" sözönüsündən sonra gerund gəlir: good at solving.", "Düzgün cümlə: My brother is very good at solving difficult problems."]',
    '{"A":"\"in\" ilə \"be interested in\" ifadəsi qurulur.","B":"\"on\" ilə \"depend on\" ifadəsi qurulur.","D":"\"for\" ilə \"be responsible for\" ifadəsi qurulur.","E":"\"with\" ilə \"be satisfied with\" ifadəsi qurulur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_11',
    'english',
    'en_prepositions',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*The manager is responsible ... training all the new employees.*',
    NULL,
    '[{"key":"A","text":"of"},{"key":"B","text":"for"},{"key":"C","text":"to"},{"key":"D","text":"with"},{"key":"E","text":"on"}]',
    '{"key":"B"}',
    '["\"be responsible for\" sabit ifadəsidir və məsuliyyət daşımaq mənasını verir.", "\"for\" sözönüsündən sonra gerund gəlir: responsible for training.", "Düzgün cümlə: The manager is responsible for training all the new employees."]',
    '{"A":"\"of\" ilə \"be afraid of\" kimi ifadələr qurulur.","C":"\"to\" ilə \"look forward to\" ifadəsi qurulur.","D":"\"with\" ilə \"be satisfied with\" ifadəsi qurulur.","E":"\"on\" ilə \"insist on\" ifadəsi qurulur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_12',
    'english',
    'en_prepositions',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*I am really looking forward ... hearing from you soon.*',
    NULL,
    '[{"key":"A","text":"for"},{"key":"B","text":"to"},{"key":"C","text":"at"},{"key":"D","text":"on"},{"key":"E","text":"about"}]',
    '{"key":"B"}',
    '["\"look forward to\" sabit ifadəsidir; buradakı \"to\" prepozisiyadır, məsdər hissəciyi deyil.", "Prepozisiyadan sonra gerund gəlir: looking forward to hearing.", "Düzgün cümlə: I am really looking forward to hearing from you soon."]',
    '{"A":"\"for\" ilə \"wait for\" ifadəsi qurulur.","C":"\"at\" yer və saat nöqtəsi üçündür.","D":"\"on\" ilə \"depend on\" ifadəsi qurulur.","E":"\"about\" ilə \"think about\" ifadəsi qurulur."}',
    1.0,
    1,
    1
  ),

  -- en_gerund_infinitive
  (
    'q_p4_en_13',
    'english',
    'en_gerund_infinitive',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*I enjoy ... to music in the evening.*',
    NULL,
    '[{"key":"A","text":"listen"},{"key":"B","text":"to listen"},{"key":"C","text":"listening"},{"key":"D","text":"listened"},{"key":"E","text":"to listening"}]',
    '{"key":"C"}',
    '["\"enjoy\" feli özündən sonra gerund tələb edir.", "Gerund = feil + ing: listening.", "Düzgün cümlə: I enjoy listening to music in the evening."]',
    '{"A":"Yalın məsdər modal fellərdən sonra işlənir, enjoy ilə yox.","B":"\"enjoy + to V1\" quruluşu səhvdir.","D":"\"listened\" zaman formasıdır, enjoy ilə işlənməz.","E":"\"to\" burada artıqdır, gerund tələb olunur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_14',
    'english',
    'en_gerund_infinitive',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*She wants ... a new phone next month.*',
    NULL,
    '[{"key":"A","text":"buy"},{"key":"B","text":"buying"},{"key":"C","text":"to buy"},{"key":"D","text":"bought"},{"key":"E","text":"to buying"}]',
    '{"key":"C"}',
    '["\"want\" feli to + V1 (məsdər) tələb edir: want to buy.", "Eyni qayda ilə işləyən fellər: need, decide, hope, plan, promise.", "Düzgün cümlə: She wants to buy a new phone next month."]',
    '{"A":"Yalın məsdər modal fellərdən sonra gəlir.","B":"\"want + gerund\" quruluşu işlənmir.","D":"\"bought\" zaman formasıdır.","E":"Məsdərdə fel V1 olmalıdır: to buy."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_15',
    'english',
    'en_gerund_infinitive',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*He suggested ... a taxi instead of walking.*',
    NULL,
    '[{"key":"A","text":"take"},{"key":"B","text":"to take"},{"key":"C","text":"taking"},{"key":"D","text":"took"},{"key":"E","text":"to taking"}]',
    '{"key":"C"}',
    '["\"suggest\" feli özündən sonra gerund tələb edir.", "Eyni qayda: avoid, enjoy, mind, finish, keep, practise.", "\"instead of\" prepozisiyasından sonra da gerund gəlir (walking)."]',
    '{"A":"\"suggest + yalın məsdər\" səhvdir.","B":"\"suggest to do\" quruluşu işlənmir.","D":"\"took\" zaman formasıdır.","E":"Məsdərdə fel V1 olmalıdır: to take."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_16',
    'english',
    'en_gerund_infinitive',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*My parents made me ... my room before going out.*',
    NULL,
    '[{"key":"A","text":"clean"},{"key":"B","text":"to clean"},{"key":"C","text":"cleaning"},{"key":"D","text":"cleaned"},{"key":"E","text":"to cleaning"}]',
    '{"key":"A"}',
    '["\"make + obyekt + yalın məsdər\" quruluşu: made me clean.", "\"make, let, help\" fellərindən sonra \"to\" işlənmir (passive-də isə \"be made to do\" olur).", "Düzgün cümlə: My parents made me clean my room before going out."]',
    '{"B":"Aktiv cümlədə \"make\"-dən sonra \"to\" işlənmir.","C":"Gerund bu quruluşa uyğun deyil.","D":"\"cleaned\" zaman formasıdır.","E":"Həm \"to\", həm \"-ing\" burada artıqdır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_17',
    'english',
    'en_gerund_infinitive',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*I clearly remember ... the door before we left.*',
    NULL,
    '[{"key":"A","text":"to lock"},{"key":"B","text":"locking"},{"key":"C","text":"lock"},{"key":"D","text":"locked"},{"key":"E","text":"to locking"}]',
    '{"key":"B"}',
    '["\"remember doing\" keçmişdə etdiyi hərəkəti xatırlamaq deməkdir.", "\"remember to do\" isə \"yadda saxla ki, et\" mənasını verir və gələcəyə aiddir.", "Cümlədə \"before we left\" keçmişə aid olduğu üçün gerund lazımdır: remember locking."]',
    '{"A":"\"remember to lock\" gələcək tapşırıq mənası verir, burada keçmiş hərəkət xatırlanır.","C":"Yalın məsdər bu quruluşda işlənmir.","D":"\"locked\" zaman formasıdır.","E":"Məsdərdə fel V1 olmalıdır: to lock."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_en_18',
    'english',
    'en_gerund_infinitive',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*She is used to ... up very early every morning.*',
    NULL,
    '[{"key":"A","text":"get"},{"key":"B","text":"getting"},{"key":"C","text":"got"},{"key":"D","text":"to get"},{"key":"E","text":"to getting"}]',
    '{"key":"B"}',
    '["\"be used to\" + gerund quruluşu \"vərdişi olmaq\" mənasını verir.", "Buradakı \"to\" prepozisiyadır, ona görə sonra -ing forması gəlir: used to getting.", "Keçmiş vərdiş üçün \"used to + V1\" işlənir və \"be\" feli ilə birləşmir."]',
    '{"A":"Prepozisiyadan sonra -ing forması lazımdır.","C":"\"got\" zaman formasıdır.","D":"\"to\" iki dəfə gələ bilməz (is used to to get).","E":"Burada ikinci \"to\" artıqdır."}',
    1.0,
    1,
    1
  );

-- -----------------------------------------------------------------------------
-- 4. KNOWLEDGE DOCUMENT + 3 CHUNKS (Tusi verified library, v2 English pack)
--    Chunks carry topic_id so retrieved context links to the curriculum topic.
--    Bilingual AZ + EN keywords inside every chunk for instant AZ matching.
-- -----------------------------------------------------------------------------
INSERT OR REPLACE INTO knowledge_documents (
  id, subject_id, title, file_name, mime_type, file_size, extracted_text, status,
  uploaded_by, verified_by, verified_at, created_at, updated_at
) VALUES (
  'kdoc_dim_en_v2',
  'english',
  'DİM Buraxılış: İngilis dili — Relative Clauses, Prepositions və Gerund/Infinitive',
  'dim-english-relative-prepositions-gerund.md',
  'text/markdown',
  2883,
  '# DİM Buraxılış: İngilis dili — Relative Clauses, Prepositions və Gerund/Infinitive\n\n## 1. Relative Clauses (who, which, that, whose, whom, where)\nRelative clauses (Azərbaycanca: nisbi budaq cümlələr, nisbi təyin cümlələri) isimdən sonra gəlir və onu təyin edir.\n- "who" -> şəxs (subject): "The man who called you is my uncle."\n- "whom" -> şəxs (object, xüsusilə prepozisiyadan sonra): "the man to whom I spoke", "both of whom work in Baku".\n- "which" -> əşya, heyvan, hadisə: "The film which we watched was boring."\n- "that" -> həm şəxs, həm əşya, yalnız defining (müəyyənedici) cümlədə: "The book that I need is here."\n- "whose" -> yiyəlik (possessive): "The girl whose bag was stolen is my sister."\n- "where" -> yer: "This is the town where my grandparents were born."\nDİM qaydaları: defining cümlədə vergül olmur, non-defining cümlədə vergül var və "that" işlənmir ("My brother, who lives in Ganja, is a teacher"). Superlativdən sonra "that" üstündür: "the best film that I have ever seen".\n\n## 2. Prepositions (in, on, at, by, for, since) — sözönülər\nZaman və yer üçün:\n- "at" -> dəqiq nöqtə, saat: "at nine o''clock", "at the bus stop".\n- "on" -> səth, həftə günü, tarix: "on the table", "on Monday", "on Monday morning", "on 5 May".\n- "in" -> böyük məkan, ay, il, günün hissəsi: "in Baku", "in May", "in 2024", "in the morning".\n"since" və "for" fərqi (DİM-də ən çox səhv edilən mövzu): "since" + başlanğıc nöqtə (since 2019, since Monday); "for" + müddət (for two hours, for three years).\n"by" iki mənada işlənir: vasitə (by bus, by car, by train) və son tarix (by Friday = ən geci cümə).\nSabit ifadələr (collocations): be good at, be responsible for, depend on, insist on, be interested in, be satisfied with, look forward to (+ gerund), at the weekend, on Sunday.\n\n## 3. Gerund and Infinitive (cerund və məsdər: -ing vs to + V1)\nGerund (V + ing) lazım olan hallar:\n- Prepozisiyadan sonra: "good at drawing", "interested in learning", "look forward to hearing".\n- Bu fellərdən sonra: enjoy, suggest, avoid, finish, mind, keep, practise, recommend -> "I enjoy listening to music."\n- Mübtəda kimi: "Reading is useful."\nInfinitive (to + V1) lazım olan hallar: want, need, decide, hope, plan, promise, refuse, try -> "She decided to study medicine."\nMənası dəyişən fellər (DİM tələsi):\n- "stop to do" = dayanıb nəyisə etmək (məqsəd); "stop doing" = etdiyi işi dayandırmaq.\n- "remember to do" = yadda saxla ki, et; "remember doing" = keçmişdə etdiyini xatırlamaq.\n- "used to + V1" = keçmiş vərdiş; "be used to + gerund" = vərdişi olmaq.\nModal fellərdən sonra "to" işlənmir: "She must study". "make / let + obyekt + yalnız məsdər": "My parents made me clean my room" (passive-də "be made to do").',
  'verified',
  'user_admin_00001',
  'user_admin_00001',
  '2026-12-10T09:09:20Z',
  '2026-12-10T09:09:20Z',
  '2026-12-10T09:09:20Z'
);

INSERT OR REPLACE INTO knowledge_chunks (
  id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at
) VALUES
  (
    'kdoc_dim_en_v2_c1',
    'kdoc_dim_en_v2',
    'english',
    'en_relative_clauses',
    0,
    '## 1. Relative Clauses / nisbi əvəzliklər (nisbi budaq cümlələr, nisbi təyin cümlələri)\nİngilis dilində relative clause isimdən sonra gəlir və onu təyin edir. Azərbaycan dilində bu, "ki" bağlayıcısı və ya feili sifət ilə verilir.\n- "who" -> şəxs, mübtəda: "The man who called you is my uncle."\n- "whom" -> şəxs, obyekt, xüsusilə prepozisiyadan sonra: "the man to whom I spoke", "I have two brothers, both of whom work in Baku."\n- "which" -> əşya, heyvan, hadisə: "The film which we watched was boring."\n- "that" -> həm şəxs, həm əşya, yalnız defining (müəyyənedici) cümlədə: "The book that I need is here." Superlativdən sonra da "that" üstündür: "the best film that I have ever seen."\n- "whose" -> yiyəlik (possessive): "The girl whose bag was stolen is my sister."\n- "where" -> yer: "This is the town where my grandparents were born."\nDİM qaydaları: defining cümlədə vergül qoyulmur və "that" işlənə bilər; non-defining (qeyri-müəyyənedici) cümlədə vergül qoyulur, "that" işlənmir: "My brother, who lives in Ganja, is a teacher." Açar sözlər: Relative Clauses, nisbi əvəzliklər, who, which, that, whose, whom, where, təyin cümləsi, budaq cümlə.',
    'DİM Buraxılış: İngilis dili — 1. Relative Clauses (nisbi əvəzliklər)',
    1,
    '2026-12-10T09:09:20Z'
  ),
  (
    'kdoc_dim_en_v2_c2',
    'kdoc_dim_en_v2',
    'english',
    'en_prepositions',
    1,
    '## 2. Prepositions / sözönülər (in, on, at, by, for, since)\nYer və zaman üçün: "at" dəqiq nöqtə və saat (at nine o''clock, at the bus stop); "on" səth, həftə günü və tarix (on the table, on Monday, on Monday morning, on 5 May); "in" böyük məkan, ay, il və günün hissəsi (in Baku, in May, in 2024, in the morning).\n"since" və "for" fərqi: "since" başlanğıc nöqtə ilə (since 2019, since Monday), "for" müddətlə (for two hours, for three years) işlənir; hər ikisi Present Perfect və Present Perfect Continuous ilə gəlir.\n"by" iki mənada: vasitə (by bus, by car, by train, by plane) və son tarix (by Friday = ən geci cümə).\nSabit ifadələr (collocations): be good at + gerund, be responsible for + gerund, depend on, insist on, be interested in, be satisfied with, look forward to + gerund.\nAçar sözlər: Prepositions, sözönülər, sözönü, in, on, at, by, for, since, zaman sözönüləri, yer sözönüləri, since və for fərqi.',
    'DİM Buraxılış: İngilis dili — 2. Prepositions (sözönülər)',
    1,
    '2026-12-10T09:09:20Z'
  ),
  (
    'kdoc_dim_en_v2_c3',
    'kdoc_dim_en_v2',
    'english',
    'en_gerund_infinitive',
    2,
    '## 3. Gerund və Infinitive / cerund və məsdər (-ing vs to + V1)\nGerund (V + ing) bu hallarda lazımdır: prepozisiyadan sonra (good at drawing, interested in learning, look forward to hearing); mübtəda kimi (Reading is useful); bu fellərdən sonra: enjoy, suggest, avoid, finish, mind, keep, practise, recommend ("I enjoy listening to music", "He suggested taking a taxi").\nInfinitive (to + V1) bu fellərdən sonra lazımdır: want, need, decide, hope, plan, promise, refuse, try ("She decided to study medicine").\nMənası dəyişən fellər (DİM tələsi): "stop to do" dayanıb nəyisə etmək (məqsəd), "stop doing" etdiyi işi dayandırmaq; "remember to do" yadda saxla ki, et, "remember doing" keçmişdə etdiyini xatırlamaq; "used to + V1" keçmiş vərdiş, "be used to + gerund" vərdişi olmaq.\nModal fellərdən sonra "to" işlənmir ("She must study", "He can swim"). "make / let / help + obyekt + yalın məsdər": "My parents made me clean my room"; passive-də "be made to do" forması işlənir.\nAçar sözlər: Gerund, Infinitive, gerund və infinitive fərqi, cerund, məsdər, -ing forması, to + V1, feili isim, enjoy gerund, want infinitive.',
    'DİM Buraxılış: İngilis dili — 3. Gerund və Infinitive (cerund və məsdər)',
    1,
    '2026-12-10T09:09:20Z'
  );
