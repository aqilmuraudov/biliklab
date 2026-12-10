-- =============================================================================
-- BilikLab - Phase 4 Kontent: Funksiyalar, Silsilələr, Çevrə və dairə (Riyaziyyat)
-- Idempotent: INSERT OR IGNORE / INSERT OR REPLACE
-- 3 mövzu + 12 mikro-dərs kartı + 18 Buraxılış MCQ sualı + 1 DİM bilik paketi (3 chunk)
-- =============================================================================
-- Tətbiq sırası:
--   1) drizzle/0000_init.sql
--   2) src/db/seed.sql
--   3) src/db/seed_expansion.sql
--   4) src/db/seed_phase3_math_az.sql
--   5) src/db/seed_phase3_english_exam.sql
--   6) src/db/seed_phase4_math.sql  (bu fayl)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. MÖVZULAR (3 yeni mövzu mövcud 'unit_math_geometry_func' bölməsi altında)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO topics (id, unit_id, subject_id, title_az, slug, summary_az, foundation_grade, is_foundation_bridge, prerequisite_topic_ids_json, difficulty, estimated_minutes, dim_frequency, is_free_preview, sort_order, is_published) VALUES
  ('math_functions', 'unit_math_geometry_func', 'math', 'Funksiyalar və qrafiklər', 'math-functions', 'Xətti və kvadratik funksiyalar, təyin və qiymətlər oblastı, parabola təpəsi və qrafiklərin çevrilməsi.', 9, 0, '["math_linear_eq","math_quadratic"]', 2, 8, 3, 1, 3, 1),
  ('math_sequences', 'unit_math_geometry_func', 'math', 'Ədədi və həndəsi silsilələr', 'math-sequences', 'Ədədi və həndəsi silsilənin n-ci hədd düsturu, fərq, vuruq, xassələr və ilk n həddin cəmi.', 9, 0, '["math_linear_eq","math_powers_roots"]', 2, 8, 3, 1, 4, 1),
  ('math_circles', 'unit_math_geometry_func', 'math', 'Çevrə və dairə', 'math-circles', 'Mərkəzi və daxilə çəkilmiş bucaqlar, toxunan və kəsən xassələri, çevrə uzunluğu və dairə sahəsi.', 9, 0, '["math_triangles_pythagoras"]', 2, 8, 3, 1, 5, 1);

-- -----------------------------------------------------------------------------
-- 2.1 MİKRO-DƏRS KARTLARI - Funksiyalar və qrafiklər (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_func_01',
    'math_functions',
    'concept',
    'Funksiya, təyin və qiymətlər oblastı',
    'Hər bir x dəyişəninə yeganə y qiyməti uyğun qoyan qaydaya funksiya deyilir: y = f(x).\n\n- Təyin oblastı D(f): x dəyişəninin ala bildiyi bütün qiymətlər.\n- Qiymətlər oblastı E(f): y dəyişəninin aldığı bütün qiymətlər.\n- Kəsrin məxrəci sıfır ola bilməz; cüt dərəcəli kökün içi ≥ 0 olmalıdır.',
    '["y = f(x)","D(f): məxrəc ≠ 0, √A üçün A ≥ 0"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_func_02',
    'math_functions',
    'formula',
    'Xətti və kvadratik funksiya düsturları',
    '- Xətti funksiya: y = kx + b (k bucaq əmsalı, b isə Oy oxu ilə kəsişmədir).\n- k > 0 olduqda funksiya artan, k < 0 olduqda azalandır.\n- Paralel düz xətlər üçün k₁ = k₂, b₁ ≠ b₂.\n- Kvadratik funksiya: y = ax² + bx + c (qrafiki paraboladır).\n- Təpə nöqtəsi: m = -b / (2a), n = f(m) = (4ac - b²) / (4a).',
    '["y = kx + b","y = ax² + bx + c","m = -b / (2a)","n = f(m)"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_func_03',
    'math_functions',
    'example',
    'Nümunə: parabolanın təpə nöqtəsi',
    'Məsələ: y = x² − 6x + 11 funksiyasının ən kiçik qiymətini tapın.\n\n1) a = 1 > 0 olduğu üçün parabolanın qolları yuxarıdır və funksiya təpə nöqtəsində ən kiçik qiymət alır.\n2) m = -(-6) / (2 · 1) = 3.\n3) n = 3² − 6 · 3 + 11 = 9 − 18 + 11 = 2.\n\nCavab: funksiyanın ən kiçik qiyməti 2-dir.',
    '["m = 3","n = 3² - 6·3 + 11 = 2"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_func_04',
    'math_functions',
    'checkpoint',
    'Sürətli yoxlama: təyin oblastı',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"f(x) = √(x − 4) + 1 / (x − 7) funksiyasının təyin oblastını tapın.","options":[{"key":"A","text":"[4; +∞)"},{"key":"B","text":"(4; 7) ∪ (7; +∞)"},{"key":"C","text":"[4; 7) ∪ (7; +∞)"},{"key":"D","text":"[7; +∞)"}],"correctKey":"C","explanationAz":"Kökaltı ifadə x − 4 ≥ 0, yəni x ≥ 4 olmalıdır. Məxrəc x − 7 ≠ 0, yəni x ≠ 7 olmalıdır. Nəticə: [4; 7) ∪ (7; +∞)."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 2.2 MİKRO-DƏRS KARTLARI - Ədədi və həndəsi silsilələr (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_seq_01',
    'math_sequences',
    'concept',
    'Ədədi və həndəsi silsilə anlayışı',
    'Ardıcıllığın hər bir həddi özündən əvvəlki həddən sabit qayda ilə alınırsa, silsilə yaranır.\n\n- Ədədi silsilə (aₙ): hər hədd əvvəlkinə sabit d fərqini əlavə etməklə alınır.\n- d > 0 isə artan, d < 0 isə azalan silsilədir.\n- Həndəsi silsilə (bₙ): hər hədd əvvəlkini sabit q vuruğuna vurmaqla alınır (b₁ ≠ 0, q ≠ 0).',
    '["aₙ₊₁ = aₙ + d","bₙ₊₁ = bₙ · q"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_seq_02',
    'math_sequences',
    'formula',
    'Silsilələrin əsas düsturları',
    '- Ədədi silsilənin n-ci həddi: aₙ = a₁ + (n − 1)d.\n- Ədədi silsilədə orta hədd xassəsi: aₙ = (aₙ₋₁ + aₙ₊₁) / 2.\n- Ədədi silsilənin ilk n həddinin cəmi: Sₙ = ((a₁ + aₙ) / 2) · n.\n- Həndəsi silsilənin n-ci həddi: bₙ = b₁ · qⁿ⁻¹.\n- Həndəsi silsilədə cəm (q ≠ 1): Sₙ = b₁(qⁿ − 1) / (q − 1).',
    '["aₙ = a₁ + (n - 1)d","Sₙ = (a₁ + aₙ)n / 2","bₙ = b₁ · qⁿ⁻¹","Sₙ = b₁(qⁿ - 1) / (q - 1)"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_seq_03',
    'math_sequences',
    'example',
    'Nümunə: ədədi silsilənin cəmi',
    'Məsələ: a₁ = 3, d = 4 olan ədədi silsilənin ilk 10 həddinin cəmini tapın.\n\n1) 10-cu həddi tapaq: a₁₀ = 3 + (10 − 1) · 4 = 3 + 36 = 39.\n2) Cəm düsturunu tətbiq edək: S₁₀ = ((3 + 39) / 2) · 10 = 21 · 10 = 210.\n\nCavab: S₁₀ = 210.',
    '["a₁₀ = 3 + 9·4 = 39","S₁₀ = (3 + 39) / 2 · 10 = 210"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_seq_04',
    'math_sequences',
    'checkpoint',
    'Sürətli yoxlama: həndəsi silsilə',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"b₁ = 2 və q = 3 olan həndəsi silsilənin 4-cü həddini tapın.","options":[{"key":"A","text":"18"},{"key":"B","text":"24"},{"key":"C","text":"54"},{"key":"D","text":"162"}],"correctKey":"C","explanationAz":"b₄ = b₁ · q³ = 2 · 3³ = 2 · 27 = 54."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 2.3 MİKRO-DƏRS KARTLARI - Çevrə və dairə (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_circ_01',
    'math_circles',
    'concept',
    'Çevrə elementləri və bucaqlar',
    'Müstəvidə verilmiş mərkəzdən R məsafəsində olan nöqtələr çoxluğu çevrədir.\n\n- Diametr d = 2R çevrənin ən böyük vətəridir.\n- Mərkəzi bucaq söykəndiyi qövsün dərəcə ölçüsünə bərabərdir.\n- Daxilə çəkilmiş bucaq söykəndiyi qövsün yarısına bərabərdir.\n- Diametrə söykənən daxilə çəkilmiş bucaq 90°-dir.',
    '["d = 2R","∠mərkəzi = ◡AB","∠daxili = ◡AB / 2"]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_circ_02',
    'math_circles',
    'formula',
    'Uzunluq, sahə və vətər-toxunan düsturları',
    '- Çevrənin uzunluğu: C = 2πR = πd.\n- Qövsün uzunluğu: l = πRα / 180°.\n- Dairənin sahəsi: S = πR².\n- Sektorun sahəsi: S_sek = πR²α / 360°.\n- Toxunan radiusa toxunma nöqtəsində perpendikulyardır; bir nöqtədən çəkilən iki toxunan bərabərdir.',
    '["C = 2πR","S = πR²","l = πRα / 180°","S_sek = πR²α / 360°"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_circ_03',
    'math_circles',
    'example',
    'Nümunə: daxilə çəkilmiş bucaq',
    'Məsələ: çevrədə AB qövsünə söykənən mərkəzi bucaq 116°-dir. Həmin qövsə söykənən daxilə çəkilmiş bucağı tapın.\n\n1) Mərkəzi bucaq qövsə bərabər olduğu üçün ◡AB = 116°.\n2) Daxilə çəkilmiş bucaq qövsün yarısına bərabərdir: 116° / 2 = 58°.\n\nCavab: 58°.',
    '["◡AB = 116°","α = 116° / 2 = 58°"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_circ_04',
    'math_circles',
    'checkpoint',
    'Sürətli yoxlama: dairənin sahəsi',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"Uzunluğu 12π sm olan çevrənin əhatə etdiyi dairənin sahəsini tapın.","options":[{"key":"A","text":"12π sm²"},{"key":"B","text":"24π sm²"},{"key":"C","text":"36π sm²"},{"key":"D","text":"144π sm²"}],"correctKey":"C","explanationAz":"C = 2πR = 12π olduğundan R = 6 sm. Sahə S = πR² = π · 6² = 36π sm²."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3. DİM BURAXILIŞ SUALLARI (18 MCQ: 6 funksiya + 6 silsilə + 6 çevrə)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO questions (
  id, subject_id, topic_id, passage_id, grade, exam_stage, question_type, difficulty,
  is_diagnostic, diagnostic_tier, prompt_markdown, media_r2_key, options_json,
  correct_answer_json, solution_steps_json, distractor_notes_json, dim_points, is_verified, is_published
) VALUES
  -- Funksiyalar və qrafiklər (6 sual: 2 asan, 2 orta, 2 çətin)
  (
    'q_p4_math_01',
    'math',
    'math_functions',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'f(x) = 3x − 5 xətti funksiyası verilmişdir. f(4) − f(−2) ifadəsinin qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"−4"},{"key":"B","text":"6"},{"key":"C","text":"18"},{"key":"D","text":"12"},{"key":"E","text":"−18"}]',
    '{"key":"C"}',
    '["x = 4 üçün f(4) = 3 · 4 − 5 = 12 − 5 = 7.","x = −2 üçün f(−2) = 3 · (−2) − 5 = −6 − 5 = −11.","Fərqi hesablayaq: f(4) − f(−2) = 7 − (−11) = 7 + 11 = 18.","Düzgün cavab C variantıdır."]',
    '{"A":"−4 cavabı 7 − (−11) əvəzinə 7 + (−11) hesablamaqla alınır.","B":"6 cavabı −5 sabitini nəzərə almadan 3 · (4 − 2) kimi hesablamaqdan alınır.","D":"12 cavabı f(−2) qiymətini səhvən −5 götürməklə alınır.","E":"−18 cavabı çıxma sırasını dəyişərək f(−2) − f(4) hesablamaqla alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_02',
    'math',
    'math_functions',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'y = (2k − 6)x + 5 funksiyasının qrafiki y = 4x − 1 düz xəttinə paraleldir. k parametrinin qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"1"},{"key":"B","text":"5"},{"key":"C","text":"3"},{"key":"D","text":"−1"},{"key":"E","text":"10"}]',
    '{"key":"B"}',
    '["İki düz xətt paralel olduqda bucaq əmsalları bərabər olur: k₁ = k₂ (və sərbəst hədlər fərqli: 5 ≠ −1).","2k − 6 = 4 tənliyini həll edək: 2k = 4 + 6 = 10.","k = 10 / 2 = 5.","Düzgün cavab B variantıdır."]',
    '{"A":"1 cavabı sağ tərəfdə 4 əvəzinə −4 götürməklə alınır: 2k − 6 = −4.","C":"3 cavabı bucaq əmsalını sıfıra bərabər etməklə (2k − 6 = 0) alınır.","D":"−1 cavabı işarə səhvi ilə 2k + 6 = 4 tənliyindən alınır.","E":"10 cavabı 2k = 10 bərabərliyində 2-yə bölməyi unutmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_03',
    'math',
    'math_functions',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'f(x) = √(12 − 3x) + 1 / (x − 2) funksiyasının təyin oblastına daxil olan natural ədədlərin cəmini tapın.',
    NULL,
    '[{"key":"A","text":"4"},{"key":"B","text":"6"},{"key":"C","text":"10"},{"key":"D","text":"8"},{"key":"E","text":"12"}]',
    '{"key":"D"}',
    '["Cüt dərəcəli kökaltı ifadə mənfi ola bilməz: 12 − 3x ≥ 0 ⇒ 3x ≤ 12 ⇒ x ≤ 4.","Kəsrin məxrəci sıfır ola bilməz: x − 2 ≠ 0 ⇒ x ≠ 2.","Təyin oblastına daxil olan natural ədədlər (x ≥ 1): 1, 3 və 4-dür (2 daxil deyil).","Onların cəmi: 1 + 3 + 4 = 8. Düzgün cavab D variantıdır."]',
    '{"A":"4 cavabı x ≤ 4 bərabərsizliyində yalnız 1 + 3 cəmini və ya ən böyük ədədi götürməklə alınır.","B":"6 cavabı 12 − 3x > 0 ciddi bərabərsizliyi ilə 1 + 2 + 3 cəmindən alınır.","C":"10 cavabı məxrəcin sıfır olmaması şərtini (x ≠ 2) unudaraq 1 + 2 + 3 + 4 toplamaqla alınır.","E":"12 cavabı kökaltı tənlikdəki 12 ədədi ilə qarışdırmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_04',
    'math',
    'math_functions',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'y = 2x² − 8x + 11 funksiyasının qiymətlər oblastını tapın.',
    NULL,
    '[{"key":"A","text":"[3; +∞)"},{"key":"B","text":"[2; +∞)"},{"key":"C","text":"(−∞; 3]"},{"key":"D","text":"[11; +∞)"},{"key":"E","text":"[5; +∞)"}]',
    '{"key":"A"}',
    '["a = 2 > 0 olduğu üçün parabolanın qolları yuxarı yönəlir və qiymətlər oblastı [n; +∞) şəklindədir.","Təpə nöqtəsinin absisi: m = −b / (2a) = −(−8) / (2 · 2) = 8 / 4 = 2.","Təpə nöqtəsinin ordinatı: n = 2 · 2² − 8 · 2 + 11 = 8 − 16 + 11 = 3.","Beləliklə, E(y) = [3; +∞). Düzgün cavab A variantıdır."]',
    '{"B":"[2; +∞) təpə nöqtəsinin absisi m = 2 ilə ordinat n = 3-ü qarışdırmaqdır.","C":"(−∞; 3] parabolanın qollarının istiqamətini səhvən aşağı götürməkdən alınır.","D":"[11; +∞) birbaşa sərbəst hədd c = 11-i minimum qiymət saymaqdan alınır.","E":"[5; +∞) x = 1 qiymətini yerinə qoymaqla (2 − 8 + 11 = 5) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_05',
    'math',
    'math_functions',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'y = x² + bx + c parabolası təpə nöqtəsi (3; −4) nöqtəsindədir. b + c cəmini tapın.',
    NULL,
    '[{"key":"A","text":"11"},{"key":"B","text":"1"},{"key":"C","text":"−7"},{"key":"D","text":"−10"},{"key":"E","text":"−1"}]',
    '{"key":"E"}',
    '["Baş əmsal a = 1 və təpə nöqtəsi (m; n) = (3; −4) olduğundan parabolanın tənliyi y = (x − 3)² − 4 şəklindədir.","Mötərizəni açaq: y = x² − 6x + 9 − 4 = x² − 6x + 5.","Buradan b = −6 və c = 5 alırıq.","Cəm: b + c = −6 + 5 = −1. Düzgün cavab E variantıdır."]',
    '{"A":"11 cavabı m = −b/2 düsturunda işarə səhvi edib b = 6 götürməklə alınır (6 + 5 = 11).","B":"1 cavabı 6 − 5 fərqini hesablamaqla alınır.","C":"−7 cavabı təpə koordinatlarını (−3 və −4) birbaşa b və c əvəzinə toplamaqdan alınır.","D":"−10 cavabı b = −6 tapdıqdan sonra c əvəzinə təpənin ordinatı −4-ü toplamaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_06',
    'math',
    'math_functions',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'y = (3x + 5) / (x − 2) funksiyasının təyin oblastına daxil olmayan a ədədi ilə qiymətlər oblastına daxil olmayan b ədədinin hasilini tapın.',
    NULL,
    '[{"key":"A","text":"−10"},{"key":"B","text":"−6"},{"key":"C","text":"6"},{"key":"D","text":"10"},{"key":"E","text":"15"}]',
    '{"key":"C"}',
    '["Məxrəc sıfır ola bilməz: x − 2 ≠ 0 ⇒ x ≠ 2. Deməli, təyin oblastına daxil olmayan ədəd a = 2.","Qiymətlər oblastını tapmaq üçün x-i y ilə ifadə edək: y(x − 2) = 3x + 5 ⇒ x(y − 3) = 2y + 5 ⇒ x = (2y + 5) / (y − 3).","y = 3 olduqda 3x + 5 = 3x − 6 ⇒ 5 = −6 alınır, yəni həll yoxdur. Deməli, b = 3.","Hasil: a · b = 2 · 3 = 6. Düzgün cavab C variantıdır."]',
    '{"A":"−10 cavabı a = −2 və b = 5 götürməklə alınır.","B":"−6 cavabı x − 2 = 0 tənliyində a = −2 işarə səhvi ilə alınır.","D":"10 cavabı kəsrin surətindəki 5 ədədini 2-yə vurmaqla alınır.","E":"15 cavabı surətdəki 3 və 5 əmsallarını vurmaqdan alınır."}',
    1.0,
    1,
    1
  ),

  -- Ədədi və həndəsi silsilələr (6 sual: 2 asan, 2 orta, 2 çətin)
  (
    'q_p4_math_07',
    'math',
    'math_sequences',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Ədədi silsilədə a₁ = 7 və silsilə fərqi d = −3 olarsa, a₆ həddini tapın.',
    NULL,
    '[{"key":"A","text":"−11"},{"key":"B","text":"−8"},{"key":"C","text":"22"},{"key":"D","text":"−5"},{"key":"E","text":"1"}]',
    '{"key":"B"}',
    '["Ədədi silsilənin n-ci hədd düsturu: aₙ = a₁ + (n − 1)d.","n = 6 üçün: a₆ = 7 + (6 − 1) · (−3) = 7 + 5 · (−3).","a₆ = 7 − 15 = −8.","Düzgün cavab B variantıdır."]',
    '{"A":"−11 cavabı (n − 1) əvəzinə n = 6 götürməklə alınır: 7 + 6 · (−3) = −11.","C":"22 cavabı d = −3 əvəzinə d = 3 götürməklə alınır: 7 + 15 = 22.","D":"−5 cavabı 5-ci həddi (a₅ = 7 − 12 = −5) hesablamaqla alınır.","E":"1 cavabı 3-cü həddi (a₃ = 7 − 6 = 1) hesablamaqla alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_08',
    'math',
    'math_sequences',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Həndəsi silsilədə b₂ = 6 və b₅ = 48 olarsa, silsilə vuruğu q-nü tapın.',
    NULL,
    '[{"key":"A","text":"2"},{"key":"B","text":"3"},{"key":"C","text":"4"},{"key":"D","text":"8"},{"key":"E","text":"14"}]',
    '{"key":"A"}',
    '["Həndəsi silsilədə b₅ = b₂ · q⁵⁻² = b₂ · q³.","Verilənləri yerinə qoyaq: 48 = 6 · q³.","q³ = 48 / 6 = 8 ⇒ q = 2.","Düzgün cavab A variantıdır."]',
    '{"B":"3 cavabı 48 / 6 = 8 əvəzinə 3 indeks fərqi ilə qarışdırmaqdan alınır.","C":"4 cavabı q³ = 8 tənliyində kub kök almaq əvəzinə 8-i 2-yə bölməklə alınır.","D":"8 cavabı q³ = 8 ifadəsindən kub kök almağı unutmaqdan alınır.","E":"14 cavabı həndəsi silsiləni ədədi silsilə kimi həll etməklə (3d = 42 ⇒ d = 14) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_09',
    'math',
    'math_sequences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    '(aₙ) ədədi silsiləsində a₃ + a₁₁ = 28 olarsa, silsilənin ilk 13 həddinin cəmini (S₁₃) tapın.',
    NULL,
    '[{"key":"A","text":"91"},{"key":"B","text":"168"},{"key":"C","text":"182"},{"key":"D","text":"196"},{"key":"E","text":"364"}]',
    '{"key":"C"}',
    '["Ədədi silsilədə indekslərinin cəmi bərabər olan hədlərin cəmi də bərabərdir: 1 + 13 = 3 + 11 = 14 olduğundan a₁ + a₁₃ = a₃ + a₁₁ = 28.","Cəm düsturunu tətbiq edək: S₁₃ = ((a₁ + a₁₃) / 2) · 13.","S₁₃ = (28 / 2) · 13 = 14 · 13 = 182.","Düzgün cavab C variantıdır."]',
    '{"A":"91 cavabı 28-i iki dəfə 2-yə bölməklə (7 · 13 = 91) alınır.","B":"168 cavabı 13 hədd əvəzinə 12 hədd götürməklə (14 · 12) alınır.","D":"196 cavabı 14 · 14 hesablama xətasından alınır.","E":"364 cavabı cəm düsturunda 2-yə bölməyi unutmaqdan (28 · 13 = 364) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_10',
    'math',
    'math_sequences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'x − 2; 2x − 1; 4x + 5 ədədləri bu ardıcıllıqla ədədi silsilənin ardıcıl üç həddidir. x-i tapın.',
    NULL,
    '[{"key":"A","text":"−1"},{"key":"B","text":"1"},{"key":"C","text":"5"},{"key":"D","text":"−5"},{"key":"E","text":"3"}]',
    '{"key":"D"}',
    '["Ədədi silsilənin orta hədd xassəsinə görə 2 · a₂ = a₁ + a₃.","2(2x − 1) = (x − 2) + (4x + 5).","4x − 2 = 5x + 3 ⇒ −2 − 3 = 5x − 4x ⇒ x = −5.","Yoxlama: −7, −11, −15 silsiləsinin fərqi −4-dür. Düzgün cavab D variantıdır."]',
    '{"A":"−1 cavabı mötərizə açarkən işarə səhvi etməklə alınır.","B":"1 cavabı 4x − 2 = 5x − 3 kimi səhv toplamaqdan alınır.","C":"5 cavabı x = −5 əvəzinə müsbət işarə götürməklə alınır.","E":"3 cavabı 2(2x − 1) əvəzinə 4x − 1 yazmaqdan (4x − 1 = 5x + 3 deyil, digər tərəfdə səhv) alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_11',
    'math',
    'math_sequences',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Müsbət hədli həndəsi silsilədə b₃ · b₇ = 144 və b₂ = 3 olarsa, b₈ həddini tapın.',
    NULL,
    '[{"key":"A","text":"12"},{"key":"B","text":"24"},{"key":"C","text":"36"},{"key":"D","text":"72"},{"key":"E","text":"48"}]',
    '{"key":"E"}',
    '["Həndəsi silsilədə indekslərinin cəmi bərabər olan hədlərin hasili bərabərdir: 3 + 7 = 2 + 8 = 10.","Ona görə b₂ · b₈ = b₃ · b₇ = 144.","3 · b₈ = 144 ⇒ b₈ = 144 / 3 = 48.","Düzgün cavab E variantıdır."]',
    '{"A":"12 cavabı b₅ = √144 = 12 həddini tapıb dayanmaqdan alınır.","B":"24 cavabı 48-i səhvən 2-yə bölməklə alınır.","C":"36 cavabı 144-ü 3 əvəzinə 4-ə bölməkdən alınır.","D":"72 cavabı 144-ü 2-yə bölməkdən alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_12',
    'math',
    'math_sequences',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Sonsuz azalan həndəsi silsilədə b₁ = 18 və silsilənin bütün hədlərinin cəmi S = 27 olarsa, bu silsilənin 3-cü həddini (b₃) tapın.',
    NULL,
    '[{"key":"A","text":"2"},{"key":"B","text":"3"},{"key":"C","text":"4"},{"key":"D","text":"6"},{"key":"E","text":"8"}]',
    '{"key":"A"}',
    '["Sonsuz azalan həndəsi silsilənin cəmi: S = b₁ / (1 − q), |q| < 1.","27 = 18 / (1 − q) ⇒ 1 − q = 18 / 27 = 2 / 3 ⇒ q = 1 / 3.","3-cü hədd: b₃ = b₁ · q² = 18 · (1 / 3)² = 18 / 9 = 2.","Düzgün cavab A variantıdır."]',
    '{"B":"3 cavabı 1 / q = 3 qiymətini q ilə qarışdırmaqdan alınır.","C":"4 cavabı b₃ = b₁ · q² əvəzinə 18-i səhv bölməklə alınır.","D":"6 cavabı 3-cü hədd əvəzinə 2-ci həddi (b₂ = 18 · 1/3 = 6) tapmaqla alınır.","E":"8 cavabı q = 2/3 götürməklə (18 · (2/3)² = 8) alınır."}',
    1.0,
    1,
    1
  ),

  -- Çevrə və dairə (6 sual: 2 asan, 2 orta, 2 çətin)
  (
    'q_p4_math_13',
    'math',
    'math_circles',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Dairənin sahəsi 49π sm² olarsa, onun çevrəsinin uzunluğunu tapın.',
    NULL,
    '[{"key":"A","text":"7π sm"},{"key":"B","text":"14π sm"},{"key":"C","text":"21π sm"},{"key":"D","text":"28π sm"},{"key":"E","text":"98π sm"}]',
    '{"key":"B"}',
    '["Dairənin sahəsi düsturu: S = πR² = 49π ⇒ R² = 49 ⇒ R = 7 sm.","Çevrənin uzunluğu düsturu: C = 2πR.","C = 2 · π · 7 = 14π sm.","Düzgün cavab B variantıdır."]',
    '{"A":"7π sm cavabı uzunluq düsturunda 2 vuruğunu unudub πR yazmaqdan alınır.","C":"21π sm cavabı 3πR hesablanması nəticəsində alınır.","D":"28π sm cavabı 4πR hesablanması nəticəsində alınır.","E":"98π sm cavabı R² = 49 ədədindən kök almadan 2-yə vurmaqla alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_14',
    'math',
    'math_circles',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Çevrənin mərkəzindən 6 sm məsafədə yerləşən vətərin uzunluğu 16 sm-dir. Çevrənin radiusunu tapın.',
    NULL,
    '[{"key":"A","text":"8 sm"},{"key":"B","text":"12 sm"},{"key":"C","text":"10 sm"},{"key":"D","text":"14 sm"},{"key":"E","text":"2√73 sm"}]',
    '{"key":"C"}',
    '["Mərkəzdən vətərə endirilən perpendikulyar vətəri yarıya bölür: 16 / 2 = 8 sm.","Yaranan düzbucaqlı üçbucaqda katetlər 6 sm və 8 sm, hipotenuz isə radiusdur.","Pifaqor teoremi ilə: R = √(6² + 8²) = √(36 + 64) = √100 = 10 sm.","Düzgün cavab C variantıdır."]',
    '{"A":"8 sm cavabı yalnız yarı-vətərin uzunluğudur, radius deyil.","B":"12 sm cavabı 6 · 2 kimi səhv hesablamaqdan alınır.","D":"14 sm cavabı Pifaqor teoremi əvəzinə 6 + 8 toplamaqla alınır.","E":"2√73 sm cavabı vətəri yarıya bölmədən √(6² + 16²) hesablamaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_15',
    'math',
    'math_circles',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Çevrə xaricindəki A nöqtəsindən çevrəyə AB toxunanı və AC kəsəni çəkilmişdir (B toxunma nöqtəsi, D və C kəsənin çevrə ilə kəsişmə nöqtələridir, D nöqtəsi A ilə C arasındadır). AD = 4 sm, DC = 5 sm olarsa, AB toxunanının uzunluğunu tapın.',
    NULL,
    '[{"key":"A","text":"2√5 sm"},{"key":"B","text":"4,5 sm"},{"key":"C","text":"9 sm"},{"key":"D","text":"6 sm"},{"key":"E","text":"36 sm"}]',
    '{"key":"D"}',
    '["Toxunan və kəsən haqqında teoremə görə: AB² = AD · AC.","AC = AD + DC = 4 + 5 = 9 sm.","AB² = 4 · 9 = 36 ⇒ AB = 6 sm.","Düzgün cavab D variantıdır."]',
    '{"A":"2√5 sm cavabı AC əvəzinə DC = 5 götürməklə (√(4 · 5)) alınır.","B":"4,5 sm cavabı AD və DC-nin ədədi ortasını tapmaqla alınır.","C":"9 sm cavabı AC kəsəninin tam uzunluğudur.","E":"36 sm cavabı AB² qiymətindən kvadrat kök almağı unutmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_16',
    'math',
    'math_circles',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Radiusu 12 sm olan dairədə mərkəzi bucağı 60° olan sektorun sahəsini tapın.',
    NULL,
    '[{"key":"A","text":"4π sm²"},{"key":"B","text":"12π sm²"},{"key":"C","text":"48π sm²"},{"key":"D","text":"144π sm²"},{"key":"E","text":"24π sm²"}]',
    '{"key":"E"}',
    '["Dairə sektorunun sahəsi düsturu: S_sek = πR² · α / 360°.","S_sek = π · 12² · 60° / 360° = π · 144 / 6.","144 / 6 = 24 olduğu üçün S_sek = 24π sm².","Düzgün cavab E variantıdır."]',
    '{"A":"4π sm² sektorun sahəsi deyil, 60°-li qövsün uzunluğudur (πRα / 180°).","B":"12π sm² 144-ü səhvən 12-yə bölməklə alınır.","C":"48π sm² məxrəcdə 360° əvəzinə 180° yazmaqdan alınır.","D":"144π sm² bütün dairənin sahəsidir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_17',
    'math',
    'math_circles',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Çevrə xaricindəki P nöqtəsindən çevrəyə PA və PB toxunanları çəkilmişdir (A və B toxunma nöqtələridir). ∠APB = 50° olarsa, toxunma nöqtələri arasında qalan kiçik AB qövsünün dərəcə ölçüsünü tapın.',
    NULL,
    '[{"key":"A","text":"130°"},{"key":"B","text":"50°"},{"key":"C","text":"65°"},{"key":"D","text":"100°"},{"key":"E","text":"230°"}]',
    '{"key":"A"}',
    '["Çevrənin O mərkəzindən toxunma nöqtələrinə çəkilən radiuslar toxunanlara perpendikulyardır: ∠OAP = ∠OBP = 90°.","OAPB dördbucaqlısının daxili bucaqlarının cəmi 360°-dir: ∠AOB + 90° + 90° + 50° = 360°.","∠AOB = 180° − 50° = 130°.","Mərkəzi bucaq söykəndiyi qövsə bərabər olduğundan kiçik AB qövsü 130°-dir. Düzgün cavab A variantıdır."]',
    '{"B":"50° cavabı xarici bucağı birbaşa qövs ölçüsü götürməkdən alınır.","C":"65° cavabı mərkəzi bucaq əvəzinə daxilə çəkilmiş bucağı (130° / 2) tapmaqdan alınır.","D":"100° cavabı 2 · 50° hesablamaqla alınır.","E":"230° cavabı kiçik qövs əvəzinə böyük AB qövsünü (360° − 130°) tapmaqdan alınır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p4_math_18',
    'math',
    'math_circles',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Çevrədə AB və CD vətərləri K nöqtəsində kəsişir. AK = 6 sm, KB = 8 sm və CK : KD = 1 : 3 olarsa, CD vətərinin uzunluğunu tapın.',
    NULL,
    '[{"key":"A","text":"4 sm"},{"key":"B","text":"12 sm"},{"key":"C","text":"14 sm"},{"key":"D","text":"16 sm"},{"key":"E","text":"48 sm"}]',
    '{"key":"D"}',
    '["Kəsişən vətərlərin xassəsinə görə: AK · KB = CK · KD.","CK = x, KD = 3x işarə edək: 6 · 8 = x · 3x ⇒ 48 = 3x².","x² = 16 ⇒ x = 4 sm (uzunluq müsbətdir).","Beləliklə, CK = 4 sm, KD = 12 sm və CD = 4 + 12 = 16 sm. Düzgün cavab D variantıdır."]',
    '{"A":"4 sm cavabı yalnız CK parçasının uzunluğudur.","B":"12 sm cavabı yalnız KD parçasının uzunluğudur.","C":"14 sm cavabı AB vətərinin uzunluğudur (6 + 8 = 14).","E":"48 sm cavabı 6 · 8 hasilini uzunluq kimi götürməkdən alınır."}',
    1.0,
    1,
    1
  );

-- -----------------------------------------------------------------------------
-- 4. RƏSMİ DİM BİLİK BAZASI (1 sənəd + 3 mövzuya bağlı chunk)
-- -----------------------------------------------------------------------------
DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_math_v2';

INSERT OR REPLACE INTO knowledge_documents (
  id, subject_id, title, file_name, mime_type, file_size, extracted_text,
  status, uploaded_by, verified_by, verified_at, created_at, updated_at
) VALUES (
  'kdoc_dim_math_v2',
  'math',
  'DİM Buraxılış: Riyaziyyat v2 - Funksiyalar, Silsilələr və Çevrə',
  'dim-math-buraxilis-qaydalar-v2.md',
  'text/markdown',
  2915,
  '# DİM Buraxılış: Riyaziyyat v2 - Funksiyalar, Silsilələr və Çevrə

## 1. Funksiyalar və qrafiklər
Funksiya y = f(x) hər bir x arqumentinə yeganə y qiyməti uyğun qoyur.
Təyin oblastı D(f) tapılarkən əsas DİM şərtləri:
- Kəsrin məxrəci sıfır ola bilməz (B ≠ 0).
- Cüt dərəcəli kökün altındakı ifadə mənfi ola bilməz (A ≥ 0).
Xətti funksiya: y = kx + b. k > 0 isə artan, k < 0 isə azalandır; k = 0 isə sabitdir. İki düz xətt k₁ = k₂ və b₁ ≠ b₂ olduqda paralel, k₁ · k₂ = −1 olduqda perpendikulyardır.
Kvadratik funksiya: y = ax² + bx + c (a ≠ 0), qrafiki paraboladır.
- Təpə nöqtəsi: m = −b / (2a), n = f(m) = (4ac − b²) / (4a).
- a > 0 olduqda qollar yuxarıdır və qiymətlər oblastı E(f) = [n; +∞); a < 0 olduqda qollar aşağıdır və E(f) = (−∞; n].
DİM tələsi: kəsr-xətti y = (ax + b)/(cx + d) funksiyasında təyin oblastı x ≠ −d/c, qiymətlər oblastı isə y ≠ a/c şərtini ödəyir.

## 2. Ədədi və həndəsi silsilələr
Ədədi silsilə (aₙ): aₙ₊₁ = aₙ + d.
- n-ci hədd: aₙ = a₁ + (n − 1)d.
- Orta hədd xassəsi: aₙ = (aₙ₋₁ + aₙ₊₁) / 2; ümumi halda k + m = p + r olduqda aₖ + aₘ = aₚ + aᵣ.
- İlk n həddin cəmi: Sₙ = ((a₁ + aₙ) / 2) · n = ((2a₁ + (n − 1)d) / 2) · n.
Həndəsi silsilə (bₙ): bₙ₊₁ = bₙ · q (b₁ ≠ 0, q ≠ 0).
- n-ci hədd: bₙ = b₁ · qⁿ⁻¹.
- Orta hədd xassəsi: bₙ² = bₙ₋₁ · bₙ₊₁; ümumi halda k + m = p + r olduqda bₖ · bₘ = bₚ · bᵣ.
- İlk n həddin cəmi (q ≠ 1): Sₙ = b₁(qⁿ − 1) / (q − 1).
- Sonsuz azalan həndəsi silsilə (|q| < 1): S = b₁ / (1 − q).
DİM tələsi: bₙ² = bₙ₋₁ · bₙ₊₁ tənliyində hədlərin müsbət olduğu verilməyibsə q həm müsbət, həm mənfi ola bilər; indeksləri (n − 1) əvəzinə n götürmək ən çox rast gəlinən səhvdir.

## 3. Çevrə və dairə
Radius R, diametr d = 2R.
- Çevrənin uzunluğu: C = 2πR = πd. Qövsün uzunluğu: l = πRα / 180°.
- Dairənin sahəsi: S = πR². Sektorun sahəsi: S_sek = πR²α / 360°.
Bucaqlar:
- Mərkəzi bucaq söykəndiyi qövsün dərəcə ölçüsünə bərabərdir.
- Daxilə çəkilmiş bucaq söykəndiyi qövsün yarısına bərabərdir.
- Diametrə söykənən daxilə çəkilmiş bucaq 90°-dir.
Vətər və toxunan xassələri:
- Mərkəzdən vətərə endirilən perpendikulyar vətəri yarıya bölür.
- Kəsişən AB və CD vətərləri üçün: AK · KB = CK · KD.
- Bir nöqtədən çəkilən toxunan radiusa perpendikulyardır; toxunan və kəsən üçün: AB² = AD · AC (D toxunan-kəsən nöqtələri arasında çevrəyə yaxın kəsişmə nöqtəsidir).
DİM tələsi: Xarici nöqtədən çəkilən iki toxunanın bucağı α olarsa, kiçik qövs 180° − α olur; sektor sahəsində 180° əvəzinə 360° yazılmalıdır.',
  'verified',
  'user_admin_00001',
  'user_admin_00001',
  '2026-12-10T22:00:00Z',
  '2026-12-10T22:00:00Z',
  '2026-12-10T22:00:00Z'
);

DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_math_v2';

INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES
  (
    'kdoc_dim_math_v2_c1',
    'kdoc_dim_math_v2',
    'math',
    'math_functions',
    0,
    '## 1. Funksiyalar və qrafiklər
Funksiya y = f(x) hər bir x arqumentinə yeganə y qiyməti uyğun qoyur.
Təyin oblastı D(f) tapılarkən əsas DİM şərtləri:
- Kəsrin məxrəci sıfır ola bilməz (B ≠ 0).
- Cüt dərəcəli kökün altındakı ifadə mənfi ola bilməz (A ≥ 0).
Xətti funksiya: y = kx + b. k > 0 isə artan, k < 0 isə azalandır; k = 0 isə sabitdir. İki düz xətt k₁ = k₂ və b₁ ≠ b₂ olduqda paralel, k₁ · k₂ = −1 olduqda perpendikulyardır.
Kvadratik funksiya: y = ax² + bx + c (a ≠ 0), qrafiki paraboladır.
- Təpə nöqtəsi: m = −b / (2a), n = f(m) = (4ac − b²) / (4a).
- a > 0 olduqda qollar yuxarıdır və qiymətlər oblastı E(f) = [n; +∞); a < 0 olduqda qollar aşağıdır və E(f) = (−∞; n].
DİM tələsi: kəsr-xətti y = (ax + b)/(cx + d) funksiyasında təyin oblastı x ≠ −d/c, qiymətlər oblastı isə y ≠ a/c şərtini ödəyir.',
    'DİM Buraxılış: Riyaziyyat v2 - 1. Funksiyalar və qrafiklər',
    1,
    '2026-12-10T22:00:00Z'
  ),
  (
    'kdoc_dim_math_v2_c2',
    'kdoc_dim_math_v2',
    'math',
    'math_sequences',
    1,
    '## 2. Ədədi və həndəsi silsilələr
Ədədi silsilə (aₙ): aₙ₊₁ = aₙ + d.
- n-ci hədd: aₙ = a₁ + (n − 1)d.
- Orta hədd xassəsi: aₙ = (aₙ₋₁ + aₙ₊₁) / 2; ümumi halda k + m = p + r olduqda aₖ + aₘ = aₚ + aᵣ.
- İlk n həddin cəmi: Sₙ = ((a₁ + aₙ) / 2) · n = ((2a₁ + (n − 1)d) / 2) · n.
Həndəsi silsilə (bₙ): bₙ₊₁ = bₙ · q (b₁ ≠ 0, q ≠ 0).
- n-ci hədd: bₙ = b₁ · qⁿ⁻¹.
- Orta hədd xassəsi: bₙ² = bₙ₋₁ · bₙ₊₁; ümumi halda k + m = p + r olduqda bₖ · bₘ = bₚ · bᵣ.
- İlk n həddin cəmi (q ≠ 1): Sₙ = b₁(qⁿ − 1) / (q − 1).
- Sonsuz azalan həndəsi silsilə (|q| < 1): S = b₁ / (1 − q).
DİM tələsi: bₙ² = bₙ₋₁ · bₙ₊₁ tənliyində hədlərin müsbət olduğu verilməyibsə q həm müsbət, həm mənfi ola bilər; indeksləri (n − 1) əvəzinə n götürmək ən çox rast gəlinən səhvdir.',
    'DİM Buraxılış: Riyaziyyat v2 - 2. Ədədi və həndəsi silsilələr',
    1,
    '2026-12-10T22:00:00Z'
  ),
  (
    'kdoc_dim_math_v2_c3',
    'kdoc_dim_math_v2',
    'math',
    'math_circles',
    2,
    '## 3. Çevrə və dairə
Radius R, diametr d = 2R.
- Çevrənin uzunluğu: C = 2πR = πd. Qövsün uzunluğu: l = πRα / 180°.
- Dairənin sahəsi: S = πR². Sektorun sahəsi: S_sek = πR²α / 360°.
Bucaqlar:
- Mərkəzi bucaq söykəndiyi qövsün dərəcə ölçüsünə bərabərdir.
- Daxilə çəkilmiş bucaq söykəndiyi qövsün yarısına bərabərdir.
- Diametrə söykənən daxilə çəkilmiş bucaq 90°-dir.
Vətər və toxunan xassələri:
- Mərkəzdən vətərə endirilən perpendikulyar vətəri yarıya bölür.
- Kəsişən AB və CD vətərləri üçün: AK · KB = CK · KD.
- Bir nöqtədən çəkilən toxunan radiusa perpendikulyardır; toxunan və kəsən üçün: AB² = AD · AC (D toxunan-kəsən nöqtələri arasında çevrəyə yaxın kəsişmə nöqtəsidir).
DİM tələsi: Xarici nöqtədən çəkilən iki toxunanın bucağı α olarsa, kiçik qövs 180° − α olur; sektor sahəsində 180° əvəzinə 360° yazılmalıdır.',
    'DİM Buraxılış: Riyaziyyat v2 - 3. Çevrə və dairə',
    1,
    '2026-12-10T22:00:00Z'
  );
