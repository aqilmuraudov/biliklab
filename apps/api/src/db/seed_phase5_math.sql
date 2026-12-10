-- =============================================================================
-- BilikLab - Phase 5 Kontent: Triqonometriya, Loqarifm və Ehtimal (Riyaziyyat)
-- Idempotent: INSERT OR IGNORE / DELETE + INSERT OR REPLACE
-- 3 mövzu + 12 mikro-dərs kartı + 18 Buraxılış MCQ sualı + 1 DİM bilik paketi (3 chunk)
-- =============================================================================
-- Tətbiq sırası:
--   1) drizzle/0000_init.sql .. 0006_tusi_runtime_settings.sql
--   2) src/db/seed.sql
--   3) src/db/seed_expansion.sql
--   4) src/db/seed_phase3_math_az.sql
--   5) src/db/seed_phase3_english_exam.sql
--   6) src/db/seed_phase4_math.sql (+ az / en / knowledge)
--   7) src/db/seed_phase5_math.sql  (bu fayl)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. MÖVZULAR (3 yeni mövzu mövcud 'unit_math_geometry_func' bölməsi altında)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO topics (id, unit_id, subject_id, title_az, slug, summary_az, foundation_grade, is_foundation_bridge, prerequisite_topic_ids_json, difficulty, estimated_minutes, dim_frequency, is_free_preview, sort_order, is_published) VALUES
  ('math_trigonometry', 'unit_math_geometry_func', 'math', 'Triqonometriyanın əsasları', 'math-trigonometry', 'Triqonometrik funksiyalar, əsas bucaqların qiymətləri, eyniliklər, rüblərdə işarələr və sadə tənliklər.', 10, 0, '["math_triangles_pythagoras","math_functions"]', 2, 9, 3, 1, 6, 1),
  ('math_logarithms', 'unit_math_geometry_func', 'math', 'Loqarifm və üstlü tənliklər', 'math-logarithms', 'Loqarifmin tərifi və xassələri, əsasın dəyişdirilməsi, üstlü və loqarifmik tənliklərin həlli.', 11, 0, '["math_powers_roots","math_functions"]', 3, 10, 3, 1, 7, 1),
  ('math_probability_stats', 'unit_math_geometry_func', 'math', 'Ehtimal və statistika', 'math-probability-stats', 'Klassik ehtimal düsturu, kombinatorika elementləri, ədədi orta, median, moda və ən böyük fərq.', 10, 0, '["math_fractions","math_percentages_ratios"]', 2, 8, 3, 1, 8, 1);

-- -----------------------------------------------------------------------------
-- 2.1 MİKRO-DƏRS KARTLARI - Triqonometriyanın əsasları (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_trig_01',
    'math_trigonometry',
    'concept',
    'Triqonometrik funksiyalar və əsas bucaqlar',
    'Düzbucaqlı üçbucaqda və vahid çevrədə iti α bucağı üçün dörd əsas nisbət təyin olunur.\n\n- sin α = qarşı katet / hipotenuz, cos α = bitişik katet / hipotenuz.\n- tg α = sin α / cos α, ctg α = cos α / sin α.\n- Əsas qiymətlər: sin 30° = cos 60° = 1/2; sin 45° = cos 45° = √2/2; sin 60° = cos 30° = √3/2.\n- Rüblərdə işarələr: I-də hamısı (+), II-də yalnız sin (+), III-də tg və ctg (+), IV-də yalnız cos (+).',
    '["sin 30° = 1/2","cos 60° = 1/2","tg 45° = 1"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_trig_02',
    'math_trigonometry',
    'formula',
    'Əsas triqonometrik eyniliklər',
    '- Əsas eynilik: sin²α + cos²α = 1.\n- Hasil eyniliyi: tg α · ctg α = 1 (α ≠ 90°k).\n- Kvadrat əlaqələr: 1 + tg²α = 1 / cos²α və 1 + ctg²α = 1 / sin²α.\n- Təklik və cütlük: sin(−α) = −sin α, tg(−α) = −tg α, cos(−α) = cos α.\n- İkiqat bucaq: sin 2α = 2 · sin α · cos α, cos 2α = cos²α − sin²α.',
    '["sin²α + cos²α = 1","tg α · ctg α = 1","1 + tg²α = 1 / cos²α"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_trig_03',
    'math_trigonometry',
    'example',
    'Nümunə: rübə görə triqonometrik qiymət',
    'Məsələ: sin α = 3/5 və 90° < α < 180° (II rüb) olarsa, cos α və tg α qiymətlərini tapın.\n\n1) cos²α = 1 − sin²α = 1 − (3/5)² = 1 − 9/25 = 16/25.\n2) II rübdə cos α < 0 olduğu üçün cos α = −4/5.\n3) tg α = sin α / cos α = (3/5) / (−4/5) = −3/4.\n\nCavab: cos α = −4/5, tg α = −3/4.',
    '["cos²α = 1 - 9/25 = 16/25","cos α = -4/5"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_trig_04',
    'math_trigonometry',
    'checkpoint',
    'Sürətli yoxlama: əsas bucaqlar',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"cos 60° + sin 30° · tg 45° ifadəsinin qiymətini tapın.","options":[{"key":"A","text":"0"},{"key":"B","text":"1/2"},{"key":"C","text":"1"},{"key":"D","text":"√3/2"}],"correctKey":"C","explanationAz":"cos 60° = 1/2, sin 30° = 1/2 və tg 45° = 1 olduğundan 1/2 + (1/2) · 1 = 1 alınır."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 2.2 MİKRO-DƏRS KARTLARI - Loqarifm və üstlü tənliklər (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_log_01',
    'math_logarithms',
    'concept',
    'Loqarifm və üstlü ifadə anlayışı',
    'a > 0, a ≠ 1 və b > 0 şərtləri daxilində aᶜ = b bərabərliyini ödəyən c ədədinə b-nin a əsasından loqarifmi deyilir: logₐ b = c.\n\n- Təyin oblastı: əsas a > 0, a ≠ 1 və loqarifm altı b > 0 olmalıdır.\n- Onluq loqarifm: lg b = log₁₀ b; natural loqarifm: ln b = logₑ b.\n- Üstlü tənlik: aᶠ⁽ˣ⁾ = aᵍ⁽ˣ⁾ olduqda f(x) = g(x) yazılır.',
    '["logₐ b = c ⇔ aᶜ = b","a > 0, a ≠ 1, b > 0"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_log_02',
    'math_logarithms',
    'formula',
    'Loqarifmin əsas xassələri',
    '- Əsas eyniliklər: logₐ 1 = 0, logₐ a = 1, a^(logₐ b) = b.\n- Hasilin loqarifmi: logₐ(x · y) = logₐ x + logₐ y (x > 0, y > 0).\n- Nisbətin loqarifmi: logₐ(x / y) = logₐ x − logₐ y.\n- Qüvvət qaydası: logₐ(xⁿ) = n · logₐ x və log_(aᵏ) b = (1 / k) · logₐ b.\n- Əsasın dəyişdirilməsi: logₐ b = log_c b / log_c a.',
    '["logₐ(x·y) = logₐ x + logₐ y","logₐ(x/y) = logₐ x - logₐ y","a^(logₐ b) = b"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_log_03',
    'math_logarithms',
    'example',
    'Nümunə: loqarifmik tənlik',
    'Məsələ: log₂(x − 1) + log₂ 3 = log₂ 15 tənliyini həll edin.\n\n1) Təyin oblastı: x − 1 > 0 ⇒ x > 1.\n2) Cəm düsturu ilə: log₂(3(x − 1)) = log₂ 15.\n3) Loqarifm altlarını bərabərləşdirək: 3(x − 1) = 15 ⇒ x − 1 = 5 ⇒ x = 6.\n4) Yoxlama: x = 6 > 1 şərtini ödəyir.\n\nCavab: x = 6.',
    '["3(x - 1) = 15","x = 6"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_log_04',
    'math_logarithms',
    'checkpoint',
    'Sürətli yoxlama: loqarifm hesablama',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"log₃ 27 + 2^(log₂ 5) ifadəsinin qiymətini tapın.","options":[{"key":"A","text":"6"},{"key":"B","text":"8"},{"key":"C","text":"12"},{"key":"D","text":"14"}],"correctKey":"B","explanationAz":"log₃ 27 = log₃(3³) = 3 və 2^(log₂ 5) = 5 olduğundan 3 + 5 = 8 alınır."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 2.3 MİKRO-DƏRS KARTLARI - Ehtimal və statistika (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_prob_01',
    'math_probability_stats',
    'concept',
    'Ehtimal və statistik göstəricilər',
    'Ehtimal hadisənin başvermə imkanını ölçür və həmişə 0 ilə 1 arasında yerləşir.\n\n- Klassik ehtimal: P(A) = m / n (m əlverişli hallar, n bütün mümkün hallar).\n- Əks hadisə: P(A'') = 1 − P(A).\n- Ədədi orta: ədədlərin cəminin sayına nisbəti.\n- Median: artan sıra ilə düzülmüş sıranın ortasındakı ədəd; moda ən çox rast gəlinən ədəddir.',
    '["P(A) = m / n","0 ≤ P(A) ≤ 1","P(A'') = 1 - P(A)"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_prob_02',
    'math_probability_stats',
    'formula',
    'Kombinatorika və statistika düsturları',
    '- Permutasiya: Pₙ = n! = 1 · 2 · ... · n.\n- Aranjeman: Aₙᵏ = n! / (n − k)! (sıra vacibdir).\n- Kombinezon: Cₙᵏ = n! / (k! · (n − k)!) (sıra vacib deyil).\n- Uyuşmayan hadisələr: P(A ∪ B) = P(A) + P(B).\n- Ən böyük fərq (dəyişmə aralığı): x_max − x_min.',
    '["Cₙᵏ = n! / (k!(n - k)!)","Aₙᵏ = n! / (n - k)!","R = x_max - x_min"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_prob_03',
    'math_probability_stats',
    'example',
    'Nümunə: kombinatorika ilə ehtimal',
    'Məsələ: Qutuda 4 qırmızı və 6 ağ kürə var. Təsadüfi seçilən 2 kürənin ikisinin də qırmızı olması ehtimalını tapın.\n\n1) Bütün hallar: C₁₀² = (10 · 9) / 2 = 45.\n2) Əlverişli hallar: C₄² = (4 · 3) / 2 = 6.\n3) Ehtimal: P = 6 / 45 = 2 / 15.\n\nCavab: 2 / 15.',
    '["C₁₀² = 45","C₄² = 6","P = 6/45 = 2/15"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_prob_04',
    'math_probability_stats',
    'checkpoint',
    'Sürətli yoxlama: klassik ehtimal',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"Zər bir dəfə atılır. 4-dən böyük xal düşməsi hadisəsinin ehtimalını tapın.","options":[{"key":"A","text":"1/6"},{"key":"B","text":"1/3"},{"key":"C","text":"1/2"},{"key":"D","text":"2/3"}],"correctKey":"B","explanationAz":"Zərdə 6 mümkün hal var. 4-dən böyük xallar 5 və 6-dır (2 əlverişli hal). P = 2/6 = 1/3."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3. DİM BURAXILIŞ SUALLARI (18 MCQ: 6 triqonometriya + 6 loqarifm + 6 ehtimal)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO questions (
  id, subject_id, topic_id, passage_id, grade, exam_stage, question_type, difficulty,
  is_diagnostic, diagnostic_tier, prompt_markdown, media_r2_key, options_json,
  correct_answer_json, solution_steps_json, distractor_notes_json, dim_points, is_verified, is_published
) VALUES
  -- Triqonometriyanın əsasları (6 sual: 2 asan, 2 orta, 2 çətin)
  (
    'q_p5_math_01',
    'math',
    'math_trigonometry',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    '2 · sin 30° + 4 · cos 60° − tg 45° ifadəsinin qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"0"},{"key":"B","text":"1"},{"key":"C","text":"2"},{"key":"D","text":"3"},{"key":"E","text":"4"}]',
    '{"key":"C"}',
    '["Əsas bucaqların qiymətlərini yazaq: sin 30° = 1/2, cos 60° = 1/2, tg 45° = 1.","İfadədə yerinə qoyaq: 2 · (1/2) + 4 · (1/2) − 1.","Hesablayaq: 1 + 2 − 1 = 2.","Düzgün cavab C variantıdır."]',
    '{"A":"0 cavabı əmsalları nəzərə almadan sin 30° + cos 60° − tg 45° hesablamaqla alınır.","B":"1 cavabı cos 60° qiymətini səhvən 1/4 götürməklə alınır.","D":"3 cavabı tg 45° = 1 ədədini çıxmağı unutmaqdan alınır.","E":"4 cavabı − tg 45° əvəzinə + tg 45° yazmaqla alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_02',
    'math',
    'math_trigonometry',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'sin α = 5/13 və α birinci rübün bucağıdır (0° < α < 90°). cos α qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"8/13"},{"key":"B","text":"12/13"},{"key":"C","text":"−12/13"},{"key":"D","text":"5/12"},{"key":"E","text":"144/169"}]',
    '{"key":"B"}',
    '["Əsas triqonometrik eyniliyə görə sin²α + cos²α = 1.","cos²α = 1 − (5/13)² = 1 − 25/169 = 144/169.","Birinci rübdə cos α > 0 olduğu üçün cos α = √(144/169) = 12/13.","Düzgün cavab B variantıdır."]',
    '{"A":"8/13 cavabı kvadratlara yüksəltmədən 1 − 5/13 hesablamaqla alınır.","C":"−12/13 cavabı birinci rübdə kosinusun müsbət olduğunu unutmaqdan alınır.","D":"5/12 cavabı cos α əvəzinə tg α nisbətini tapmaqla alınır.","E":"144/169 cavabı cos²α qiymətindən kvadrat kök almağı unutmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_03',
    'math',
    'math_trigonometry',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'tg α = 3/4 və 180° < α < 270° (III rüb) olarsa, sin α + cos α cəmini tapın.',
    NULL,
    '[{"key":"A","text":"−1,4"},{"key":"B","text":"1,4"},{"key":"C","text":"−0,2"},{"key":"D","text":"0,2"},{"key":"E","text":"−1,75"}]',
    '{"key":"A"}',
    '["1 + tg²α = 1 / cos²α düsturuna görə 1 + (3/4)² = 1 + 9/16 = 25/16 = 1 / cos²α ⇒ cos²α = 16/25.","III rübdə sin α < 0 və cos α < 0 olduğundan cos α = −4/5.","sin α = tg α · cos α = (3/4) · (−4/5) = −3/5.","Cəm: sin α + cos α = −3/5 + (−4/5) = −7/5 = −1,4. Düzgün cavab A variantıdır."]',
    '{"B":"1,4 cavabı III rübdə sin α və cos α-nın mənfi işarələrini nəzərə almamaqdan alınır.","C":"−0,2 cavabı sin α qiymətini müsbət (3/5) götürməklə alınır.","D":"0,2 cavabı 4/5 − 3/5 fərqini hesablamaqla alınır.","E":"−1,75 cavabı −(3/4 + 1) kimi səhv hesablamaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_04',
    'math',
    'math_trigonometry',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'sin α · cos α = 0,3 olarsa, (sin α + cos α)² ifadəsinin qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"1,3"},{"key":"B","text":"1,6"},{"key":"C","text":"0,6"},{"key":"D","text":"1,9"},{"key":"E","text":"0,4"}]',
    '{"key":"B"}',
    '["Cəmin kvadratı düsturunu tətbiq edək: (sin α + cos α)² = sin²α + 2 · sin α · cos α + cos²α.","Əsas eyniliyə görə sin²α + cos²α = 1.","İfadəni hesablayaq: 1 + 2 · 0,3 = 1 + 0,6 = 1,6.","Düzgün cavab B variantıdır."]',
    '{"A":"1,3 cavabı ikiqat hasil yerinə sadəcə sin α · cos α = 0,3 əlavə etməklə alınır.","C":"0,6 cavabı sin²α + cos²α = 1 cəmini nəzərə almamaqdan alınır.","D":"1,9 cavabı 1 + 3 · 0,3 kimi səhv əmsal yazmaqdan alınır.","E":"0,4 cavabı (sin α + cos α)² əvəzinə (sin α − cos α)² = 1 − 2 · 0,3 hesablamaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_05',
    'math',
    'math_trigonometry',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'sin α − cos α = 0,6 olarsa, sin α · cos α hasilinin qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"0,18"},{"key":"B","text":"0,64"},{"key":"C","text":"0,32"},{"key":"D","text":"−0,32"},{"key":"E","text":"0,4"}]',
    '{"key":"C"}',
    '["Bərabərliyin hər iki tərəfini kvadrata yüksəldək: (sin α − cos α)² = 0,6² = 0,36.","Mötərizəni açaq: sin²α − 2 · sin α · cos α + cos²α = 0,36.","sin²α + cos²α = 1 olduğundan 1 − 2 · sin α · cos α = 0,36 ⇒ 2 · sin α · cos α = 0,64.","sin α · cos α = 0,64 / 2 = 0,32. Düzgün cavab C variantıdır."]',
    '{"A":"0,18 cavabı 1-dən çıxmadan 0,36 / 2 hesablamaqla alınır.","B":"0,64 cavabı 2 · sin α · cos α qiymətini 2-yə bölməyi unutmaqdan alınır.","D":"−0,32 cavabı (0,36 − 1) / 2 kimi işarə səhvi etməklə alınır.","E":"0,4 cavabı kvadrata yüksəltmədən 1 − 0,6 hesablamaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_06',
    'math',
    'math_trigonometry',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    '2 · sin²x + 3 · cos x = 0 tənliyinin [0°; 180°] parçasındakı kökünü tapın.',
    NULL,
    '[{"key":"A","text":"30°"},{"key":"B","text":"60°"},{"key":"C","text":"90°"},{"key":"D","text":"120°"},{"key":"E","text":"150°"}]',
    '{"key":"D"}',
    '["sin²x = 1 − cos²x əvəzləməsini aparaq: 2(1 − cos²x) + 3 · cos x = 0 ⇒ 2 · cos²x − 3 · cos x − 2 = 0.","cos x = t işarə edək: 2t² − 3t − 2 = 0 ⇒ (2t + 1)(t − 2) = 0.","t = 2 ola bilməz (|cos x| ≤ 1), ona görə cos x = −1/2.","[0°; 180°] parçasında cos x = −1/2 tənliyinin yeganə kökü x = 120°-dir. Düzgün cavab D variantıdır."]',
    '{"A":"30° cavabı cos x = √3/2 kimi səhv əvəzləmə etməklə alınır.","B":"60° cavabı 2t² − 3t − 2 = 0 tənliyində kökü t = −1/2 əvəzinə t = 1/2 götürməklə alınır.","C":"90° cavabı cos x = 0 qəbul etməklə alınır.","E":"150° cavabı cos x = −1/2 əvəzinə cos x = −√3/2 və ya sin x = 1/2 götürməklə alınır."}',
    1.0,
    1,
    1
  ),

  -- Loqarifm və üstlü tənliklər (6 sual: 2 asan, 2 orta, 2 çətin)
  (
    'q_p5_math_07',
    'math',
    'math_logarithms',
    NULL,
    11,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'log₂ 32 + log₅ 1 − lg 100 ifadəsinin qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"2"},{"key":"B","text":"3"},{"key":"C","text":"4"},{"key":"D","text":"7"},{"key":"E","text":"8"}]',
    '{"key":"B"}',
    '["Hər bir həddi ayrı-ayrı hesablayaq: log₂ 32 = log₂(2⁵) = 5.","İstənilən əsasdan 1-in loqarifmi sıfırdır: log₅ 1 = 0.","lg 100 = log₁₀(10²) = 2.","Cəm: 5 + 0 − 2 = 3. Düzgün cavab B variantıdır."]',
    '{"A":"2 cavabı log₂ 32 qiymətini səhvən 4 götürməklə (4 + 0 − 2) alınır.","C":"4 cavabı log₅ 1 = 1 götürməklə (5 + 1 − 2) alınır.","D":"7 cavabı − lg 100 əvəzinə + lg 100 yazmaqla (5 + 0 + 2) alınır.","E":"8 cavabı həm log₅ 1 = 1, həm də + 2 götürməklə alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_08',
    'math',
    'math_logarithms',
    NULL,
    11,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    '3^(2x − 1) = 27 üstlü tənliyini həll edin.',
    NULL,
    '[{"key":"A","text":"1"},{"key":"B","text":"2"},{"key":"C","text":"3"},{"key":"D","text":"4"},{"key":"E","text":"5"}]',
    '{"key":"B"}',
    '["27 ədədini 3 əsasında yazaq: 27 = 3³.","Tənlik 3^(2x − 1) = 3³ şəklini alır.","Əsaslar bərabər olduğundan üstləri bərabərləşdirək: 2x − 1 = 3.","2x = 4 ⇒ x = 2. Düzgün cavab B variantıdır."]',
    '{"A":"1 cavabı 2x − 1 = 3 tənliyində 2x = 3 − 1 kimi işarə səhvi etməklə alınır.","C":"3 cavabı 27 = 3³ qüvvət üstünü birbaşa x kimi götürməklə alınır.","D":"4 cavabı 2x = 4 bərabərliyində 2-yə bölməyi unutmaqdan alınır.","E":"5 cavabı 27 ədədini 3⁹ kimi yazmaqla (2x − 1 = 9) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_09',
    'math',
    'math_logarithms',
    NULL,
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'log₃(2x − 5) = 2 tənliyinin kökünü tapın.',
    NULL,
    '[{"key":"A","text":"2"},{"key":"B","text":"4"},{"key":"C","text":"5,5"},{"key":"D","text":"7"},{"key":"E","text":"14"}]',
    '{"key":"D"}',
    '["Loqarifmin tərifinə görə: 2x − 5 = 3².","3² = 9 olduğundan 2x − 5 = 9.","2x = 14 ⇒ x = 7.","Yoxlama: 2 · 7 − 5 = 9 > 0, şərt ödənilir. Düzgün cavab D variantıdır."]',
    '{"A":"2 cavabı 2x = 9 − 5 = 4 kimi işarə səhvi etməklə alınır.","B":"4 cavabı 3² əvəzinə 3 yazmaqla (2x − 5 = 3) alınır.","C":"5,5 cavabı 3² əvəzinə 3 · 2 = 6 götürməklə (2x − 5 = 6) alınır.","E":"14 cavabı 2x = 14 bərabərliyində 2-yə bölməyi unutmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_10',
    'math',
    'math_logarithms',
    NULL,
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'log₂ 12 + log₂ 6 − log₂ 9 ifadəsinin qiymətini hesablayın.',
    NULL,
    '[{"key":"A","text":"2"},{"key":"B","text":"3"},{"key":"C","text":"4"},{"key":"D","text":"8"},{"key":"E","text":"9"}]',
    '{"key":"B"}',
    '["Loqarifmin toplama və çıxma xassələrini tətbiq edək: log₂((12 · 6) / 9).","Kəsri hesablayaq: (12 · 6) / 9 = 72 / 9 = 8.","log₂ 8 = log₂(2³) = 3.","Düzgün cavab B variantıdır."]',
    '{"A":"2 cavabı log₂ 4 = 2 kimi səhv ixtisar nəticəsində alınır.","C":"4 cavabı log₂ 8 qiymətini 8 / 2 = 4 kimi hesablamaqdan alınır.","D":"8 cavabı loqarifm altındakı 8 ədədini son cavab saymaqdan alınır.","E":"9 cavabı loqarifmsiz 12 + 6 − 9 = 9 hesablamaqla alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_11',
    'math',
    'math_logarithms',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    '4^x − 6 · 2^x + 8 = 0 tənliyinin köklərinin cəmini tapın.',
    NULL,
    '[{"key":"A","text":"1"},{"key":"B","text":"2"},{"key":"C","text":"3"},{"key":"D","text":"6"},{"key":"E","text":"8"}]',
    '{"key":"C"}',
    '["4^x = (2^x)² olduğundan t = 2^x (t > 0) əvəzləməsi aparaq.","t² − 6t + 8 = 0 kvadrat tənliyini həll edək: (t − 2)(t − 4) = 0 ⇒ t₁ = 2, t₂ = 4.","Buradan 2^x = 2 ⇒ x₁ = 1 və 2^x = 4 ⇒ x₂ = 2.","Köklərin cəmi: x₁ + x₂ = 1 + 2 = 3. Düzgün cavab C variantıdır."]',
    '{"A":"1 cavabı yalnız birinci kökü (x₁ = 1) tapıb dayanmaqdan alınır.","B":"2 cavabı yalnız ikinci kökü (x₂ = 2) tapıb dayanmaqdan alınır.","D":"6 cavabı Viyet teoremi ilə t₁ + t₂ = 6 cəmini x köklərinin cəmi saymaqdan alınır.","E":"8 cavabı sərbəst hədd olan t₁ · t₂ = 8 hasilini götürməkdən alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_12',
    'math',
    'math_logarithms',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'log₂(x − 3) + log₂(x − 1) = 3 tənliyini həll edin.',
    NULL,
    '[{"key":"A","text":"−1"},{"key":"B","text":"4"},{"key":"C","text":"5"},{"key":"D","text":"−1 və 5"},{"key":"E","text":"6"}]',
    '{"key":"C"}',
    '["Təyin oblastı: x − 3 > 0 və x − 1 > 0 ⇒ x > 3.","Loqarifmlərin cəmi qaydası ilə: log₂((x − 3)(x − 1)) = 3 ⇒ (x − 3)(x − 1) = 2³ = 8.","x² − 4x + 3 = 8 ⇒ x² − 4x − 5 = 0 ⇒ (x − 5)(x + 1) = 0 ⇒ x₁ = 5, x₂ = −1.","Təyin oblastına (x > 3) görə x = −1 kənar kökdür, yeganə həll x = 5-dir. Düzgün cavab C variantıdır."]',
    '{"A":"−1 cavabı kənar kökü düzgün həll kimi seçməkdən alınır.","B":"4 cavabı x₁ + x₂ = 4 köklər cəmini cavab götürməkdən alınır.","D":"−1 və 5 cavabı təyin oblastını (x > 3) yoxlamağı unutmaqdan alınır.","E":"6 cavabı hasil əvəzinə (x − 3) + (x − 1) = 8 kimi toplamaqla alınır."}',
    1.0,
    1,
    1
  ),

  -- Ehtimal və statistika (6 sual: 2 asan, 2 orta, 2 çətin)
  (
    'q_p5_math_13',
    'math',
    'math_probability_stats',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Qutuda 5 ağ, 7 qara və 8 qırmızı kürə var. Qutudan təsadüfi çıxarılan bir kürənin qara olması ehtimalını tapın.',
    NULL,
    '[{"key":"A","text":"0,25"},{"key":"B","text":"0,35"},{"key":"C","text":"0,4"},{"key":"D","text":"0,65"},{"key":"E","text":"0,7"}]',
    '{"key":"B"}',
    '["Qutudakı bütün kürələrin sayı: n = 5 + 7 + 8 = 20.","Qara kürələrin sayı: m = 7.","Ehtimal: P = m / n = 7 / 20 = 0,35.","Düzgün cavab B variantıdır."]',
    '{"A":"0,25 cavabı ağ kürənin çıxması ehtimalıdır (5 / 20).","C":"0,4 cavabı qırmızı kürənin çıxması ehtimalıdır (8 / 20).","D":"0,65 cavabı çıxarılan kürənin qara olmaması ehtimalıdır (1 − 0,35).","E":"0,7 cavabı məxrəcdə 20 əvəzinə 10 götürməklə (7 / 10) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_14',
    'math',
    'math_probability_stats',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    '12; 15; 12; 18; 23 ədədlər sırasının ədədi ortasını tapın.',
    NULL,
    '[{"key":"A","text":"12"},{"key":"B","text":"15"},{"key":"C","text":"16"},{"key":"D","text":"17"},{"key":"E","text":"20"}]',
    '{"key":"C"}',
    '["Sıradakı ədədlərin cəmini tapaq: 12 + 15 + 12 + 18 + 23 = 80.","Sırada 5 ədəd var.","Ədədi orta: 80 / 5 = 16.","Düzgün cavab C variantıdır."]',
    '{"A":"12 cavabı ədədi orta əvəzinə sıranın modasını götürməkdən alınır.","B":"15 cavabı artan sırada ortadakı ədədi (medianı) götürməkdən alınır.","D":"17 cavabı təkrarlanan 12 ədədini bir dəfə sayıb (12 + 15 + 18 + 23) / 4 hesablamaqdan alınır.","E":"20 cavabı 80 cəmini 5 əvəzinə 4-ə bölməkdən alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_15',
    'math',
    'math_probability_stats',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    '7; 3; 9; 5; 7; 11; 4; 6 ədədlər sırasının medianı ilə ən böyük fərqinin (dəyişmə aralığının) cəmini tapın.',
    NULL,
    '[{"key":"A","text":"13,5"},{"key":"B","text":"14"},{"key":"C","text":"14,5"},{"key":"D","text":"15"},{"key":"E","text":"17,5"}]',
    '{"key":"C"}',
    '["Sıranı artan sıra ilə düzək: 3; 4; 5; 6; 7; 7; 9; 11 (8 ədəd).","Ortadakı iki ədəd (4-cü və 5-ci) 6 və 7 olduğu üçün median: (6 + 7) / 2 = 6,5.","Ən böyük fərq: 11 − 3 = 8.","Cəm: 6,5 + 8 = 14,5. Düzgün cavab C variantıdır."]',
    '{"A":"13,5 cavabı ən böyük fərq əvəzinə moda (7) əlavə etməklə (6,5 + 7) alınır.","B":"14 cavabı sıranı düzmədən ortadakı 5 və 7-nin ortasını (6) götürüb 6 + 8 toplamaqla alınır.","D":"15 cavabı median əvəzinə 5-ci hədd olan 7-ni götürməklə (7 + 8) alınır.","E":"17,5 cavabı ən böyük fərq yerinə ən böyük ədəd 11-i toplamaqla (6,5 + 11) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_16',
    'math',
    'math_probability_stats',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'İki zər eyni vaxtda atılır. Düşən xalların cəminin 9 olması hadisəsinin ehtimalını tapın.',
    NULL,
    '[{"key":"A","text":"1/12"},{"key":"B","text":"1/9"},{"key":"C","text":"1/6"},{"key":"D","text":"2/9"},{"key":"E","text":"1/4"}]',
    '{"key":"B"}',
    '["İki zər atıldıqda mümkün bütün halların sayı: n = 6 · 6 = 36.","Cəmi 9 olan xal cütləri: (3; 6), (4; 5), (5; 4), (6; 3), yəni m = 4 əlverişli hal.","Ehtimal: P = 4 / 36 = 1 / 9.","Düzgün cavab B variantıdır."]',
    '{"A":"1/12 cavabı 3 əlverişli hal götürməklə (3 / 36) alınır.","C":"1/6 cavabı 6 əlverişli hal götürməklə (6 / 36) alınır.","D":"2/9 cavabı 8 / 36 kimi halları iki dəfə saymaqla alınır.","E":"1/4 cavabı cəm olan 9-u əlverişli hal sayı götürməklə (9 / 36) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_17',
    'math',
    'math_probability_stats',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Qutuda 6 ağ və 4 qara kürə var. Təsadüfi seçilən 2 kürənin ikisinin də ağ olması ehtimalını tapın.',
    NULL,
    '[{"key":"A","text":"9/25"},{"key":"B","text":"1/3"},{"key":"C","text":"2/5"},{"key":"D","text":"3/5"},{"key":"E","text":"1/15"}]',
    '{"key":"B"}',
    '["Bütün kürələrin sayı 10-dur. 10 kürədən 2-sini seçmə üsulları: C₁₀² = (10 · 9) / 2 = 45.","6 ağ kürədən 2-sini seçmə üsulları: C₆² = (6 · 5) / 2 = 15.","Ehtimal: P = 15 / 45 = 1 / 3.","Düzgün cavab B variantıdır."]',
    '{"A":"9/25 cavabı kürəni geri qaytarmaqla seçilmiş kimi (6/10) · (6/10) hesablamaqdan alınır.","C":"2/5 cavabı 1 qara kürənin çıxması ehtimalını (4 / 10) götürməklə alınır.","D":"3/5 cavabı yalnız 1 ağ kürənin çıxması ehtimalını (6 / 10) götürməklə alınır.","E":"1/15 cavabı (6/10) · (1/9) kimi səhv surət yazmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_math_18',
    'math',
    'math_probability_stats',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Bir qutuda 3 qırmızı və 5 yaşıl şar var. Təsadüfi çıxarılan 2 şarın müxtəlif rəngdə olması ehtimalını tapın.',
    NULL,
    '[{"key":"A","text":"13/28"},{"key":"B","text":"15/56"},{"key":"C","text":"15/28"},{"key":"D","text":"15/64"},{"key":"E","text":"3/8"}]',
    '{"key":"C"}',
    '["Cəmi 3 + 5 = 8 şar var. 8 şardan 2-sini seçmə üsulları: C₈² = (8 · 7) / 2 = 28.","Müxtəlif rəngdə olması üçün 1 qırmızı və 1 yaşıl seçilməlidir: C₃¹ · C₅¹ = 3 · 5 = 15.","Ehtimal: P = 15 / 28.","Düzgün cavab C variantıdır."]',
    '{"A":"13/28 cavabı şarların eyni rəngdə olması ehtimalıdır ((C₃² + C₅²) / C₈²).","B":"15/56 cavabı sıra nəzərə alınanda 2-yə vurmağı unutmaqdan ((3 · 5) / (8 · 7)) alınır.","D":"15/64 cavabı şarları geri qaytararaq ardıcıl seçmə kimi (3/8) · (5/8) hesablamaqdan alınır.","E":"3/8 cavabı yalnız 1 şarın qırmızı çıxması ehtimalıdır."}',
    1.0,
    1,
    1
  );

-- -----------------------------------------------------------------------------
-- 4. RƏSMİ DİM BİLİK BAZASI (1 sənəd + 3 mövzuya bağlı chunk)
-- -----------------------------------------------------------------------------
DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_math_v3';

INSERT OR REPLACE INTO knowledge_documents (
  id, subject_id, title, file_name, mime_type, file_size, extracted_text,
  status, uploaded_by, verified_by, verified_at, created_at, updated_at
) VALUES (
  'kdoc_dim_math_v3',
  'math',
  'DİM Buraxılış: Riyaziyyat v3 - Triqonometriya, Loqarifm və Ehtimal',
  'dim-math-buraxilis-qaydalar-v3.md',
  'text/markdown',
  2601,
  '# DİM Buraxılış: Riyaziyyat v3 - Triqonometriya, Loqarifm və Ehtimal

## 1. Triqonometriyanın əsasları
Düzbucaqlı üçbucaqda iti α bucağı üçün: sin α = qarşı katet / hipotenuz, cos α = bitişik katet / hipotenuz, tg α = sin α / cos α, ctg α = cos α / sin α.
Əsas bucaqlar:
- 30°: sin 30° = 1/2, cos 30° = √3/2, tg 30° = √3/3, ctg 30° = √3.
- 45°: sin 45° = √2/2, cos 45° = √2/2, tg 45° = 1, ctg 45° = 1.
- 60°: sin 60° = √3/2, cos 60° = 1/2, tg 60° = √3, ctg 60° = √3/3.
Əsas triqonometrik eyniliklər:
- sin²α + cos²α = 1
- tg α · ctg α = 1
- 1 + tg²α = 1 / cos²α; 1 + ctg²α = 1 / sin²α
Rüblərdə işarələr: I rübdə hamısı (+); II rübdə yalnız sin α (+); III rübdə tg α və ctg α (+); IV rübdə yalnız cos α (+).
DİM tələsi: rüb verilmədikdə cos α = ±√(1 − sin²α) iki işarəli ola bilər; verilən rübə görə işarəni seçmək mütləqdir.

## 2. Loqarifm və üstlü tənliklər
a > 0, a ≠ 1 və b > 0 olduqda logₐ b = c ⇔ aᶜ = b. Onluq loqarifm lg b = log₁₀ b, natural loqarifm ln b = logₑ b.
Əsas loqarifmik xassələr (x > 0, y > 0):
- logₐ 1 = 0, logₐ a = 1, a^(logₐ b) = b
- logₐ(x · y) = logₐ x + logₐ y
- logₐ(x / y) = logₐ x − logₐ y
- logₐ(xⁿ) = n · logₐ x; log_(aᵏ) b = (1 / k) · logₐ b
- Əsasın dəyişdirilməsi: logₐ b = log_c b / log_c a
Üstlü tənliklər: aᶠ⁽ˣ⁾ = aᵍ⁽ˣ⁾ ⇔ f(x) = g(x) (a > 0, a ≠ 1); a²ˣ tipli tənliklərdə t = aˣ > 0 əvəzləməsi aparılır.
DİM tələsi: loqarifmik tənliklərdə tapılan köklər mütləq təyin oblastında (loqarifm altı > 0, əsas > 0 və ≠ 1) yoxlanılmalıdır.

## 3. Ehtimal və statistika
Klassik ehtimal: P(A) = m / n, burada m əlverişli halların sayı, n bütün mümkün bərabərehtimallı halların sayıdır (0 ≤ P(A) ≤ 1).
Əks hadisə: P(A'') = 1 − P(A). Uyuşmayan hadisələr üçün P(A ∪ B) = P(A) + P(B).
Kombinatorika düsturları:
- Permutasiya: Pₙ = n!
- Aranjeman: Aₙᵏ = n! / (n − k)!
- Kombinezon: Cₙᵏ = n! / (k! · (n − k)!)
Statistik göstəricilər:
- Ədədi orta: bütün ədədlərin cəminin sayına nisbəti.
- Median: artan sıra ilə düzülmüş sıranın ortasındakı ədəd (say cüt olduqda ortadakı iki ədədin ədədi ortası).
- Moda: sırada ən çox təkrarlanan ədəd.
- Ən böyük fərq (dəyişmə aralığı): ən böyük ədədlə ən kiçik ədədin fərqi.
DİM tələsi: medianı tapmazdan əvvəl sıranı mütləq artan (və ya azalan) sıra ilə düzmək lazımdır.',
  'verified',
  'user_admin_00001',
  'user_admin_00001',
  '2026-12-10T22:55:00Z',
  '2026-12-10T22:55:00Z',
  '2026-12-10T22:55:00Z'
);

DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_math_v3';

INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES
  (
    'kdoc_dim_math_v3_c1',
    'kdoc_dim_math_v3',
    'math',
    'math_trigonometry',
    0,
    '## 1. Triqonometriyanın əsasları
Düzbucaqlı üçbucaqda iti α bucağı üçün: sin α = qarşı katet / hipotenuz, cos α = bitişik katet / hipotenuz, tg α = sin α / cos α, ctg α = cos α / sin α.
Əsas bucaqlar:
- 30°: sin 30° = 1/2, cos 30° = √3/2, tg 30° = √3/3, ctg 30° = √3.
- 45°: sin 45° = √2/2, cos 45° = √2/2, tg 45° = 1, ctg 45° = 1.
- 60°: sin 60° = √3/2, cos 60° = 1/2, tg 60° = √3, ctg 60° = √3/3.
Əsas triqonometrik eyniliklər:
- sin²α + cos²α = 1
- tg α · ctg α = 1
- 1 + tg²α = 1 / cos²α; 1 + ctg²α = 1 / sin²α
Rüblərdə işarələr: I rübdə hamısı (+); II rübdə yalnız sin α (+); III rübdə tg α və ctg α (+); IV rübdə yalnız cos α (+).
DİM tələsi: rüb verilmədikdə cos α = ±√(1 − sin²α) iki işarəli ola bilər; verilən rübə görə işarəni seçmək mütləqdir.',
    'DİM Buraxılış: Riyaziyyat v3 - 1. Triqonometriyanın əsasları',
    1,
    '2026-12-10T22:55:00Z'
  ),
  (
    'kdoc_dim_math_v3_c2',
    'kdoc_dim_math_v3',
    'math',
    'math_logarithms',
    1,
    '## 2. Loqarifm və üstlü tənliklər
a > 0, a ≠ 1 və b > 0 olduqda logₐ b = c ⇔ aᶜ = b. Onluq loqarifm lg b = log₁₀ b, natural loqarifm ln b = logₑ b.
Əsas loqarifmik xassələr (x > 0, y > 0):
- logₐ 1 = 0, logₐ a = 1, a^(logₐ b) = b
- logₐ(x · y) = logₐ x + logₐ y
- logₐ(x / y) = logₐ x − logₐ y
- logₐ(xⁿ) = n · logₐ x; log_(aᵏ) b = (1 / k) · logₐ b
- Əsasın dəyişdirilməsi: logₐ b = log_c b / log_c a
Üstlü tənliklər: aᶠ⁽ˣ⁾ = aᵍ⁽ˣ⁾ ⇔ f(x) = g(x) (a > 0, a ≠ 1); a²ˣ tipli tənliklərdə t = aˣ > 0 əvəzləməsi aparılır.
DİM tələsi: loqarifmik tənliklərdə tapılan köklər mütləq təyin oblastında (loqarifm altı > 0, əsas > 0 və ≠ 1) yoxlanılmalıdır.',
    'DİM Buraxılış: Riyaziyyat v3 - 2. Loqarifm və üstlü tənliklər',
    1,
    '2026-12-10T22:55:00Z'
  ),
  (
    'kdoc_dim_math_v3_c3',
    'kdoc_dim_math_v3',
    'math',
    'math_probability_stats',
    2,
    '## 3. Ehtimal və statistika
Klassik ehtimal: P(A) = m / n, burada m əlverişli halların sayı, n bütün mümkün bərabərehtimallı halların sayıdır (0 ≤ P(A) ≤ 1).
Əks hadisə: P(A'') = 1 − P(A). Uyuşmayan hadisələr üçün P(A ∪ B) = P(A) + P(B).
Kombinatorika düsturları:
- Permutasiya: Pₙ = n!
- Aranjeman: Aₙᵏ = n! / (n − k)!
- Kombinezon: Cₙᵏ = n! / (k! · (n − k)!)
Statistik göstəricilər:
- Ədədi orta: bütün ədədlərin cəminin sayına nisbəti.
- Median: artan sıra ilə düzülmüş sıranın ortasındakı ədəd (say cüt olduqda ortadakı iki ədədin ədədi ortası).
- Moda: sırada ən çox təkrarlanan ədəd.
- Ən böyük fərq (dəyişmə aralığı): ən böyük ədədlə ən kiçik ədədin fərqi.
DİM tələsi: medianı tapmazdan əvvəl sıranı mütləq artan (və ya azalan) sıra ilə düzmək lazımdır.',
    'DİM Buraxılış: Riyaziyyat v3 - 3. Ehtimal və statistika',
    1,
    '2026-12-10T22:55:00Z'
  );
