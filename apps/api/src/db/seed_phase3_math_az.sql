-- =============================================================================
-- BilikLab - Phase 3 Kontent: Faiz/Nisbət, Üçbucaqlar (Riyaziyyat)
--                        Feil formaları, Mürəkkəb cümlələr (Azərbaycan dili)
-- Idempotent: INSERT OR IGNORE
-- 1 bölmə + 4 mövzu + 16 mikro-dərs kartı + 20 Buraxılış MCQ sualı
-- =============================================================================
-- Tətbiq sırası:
--   1) drizzle/0000_init.sql
--   2) src/db/seed.sql
--   3) src/db/seed_expansion.sql
--   4) src/db/seed_phase3_math_az.sql  (bu fayl)
--   5) src/db/seed_phase3_english_exam.sql
--
-- Qeyd: seed_phase3_english_exam.sql faylındakı exam_buraxilis_11_mix3 sınağı
-- bu fayldakı q_p3_math_01..05 və q_p3_az_01..05 suallarına istinad edir.
-- Ona görə bu fayl ingilis faylından əvvəl tətbiq olunmalıdır.
--
--   npx wrangler d1 execute biliklab-db --remote --file=./src/db/seed_phase3_math_az.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. BÖLMƏ (1 yeni Riyaziyyat bölməsi)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO units (id, subject_id, grade, title_az, description_az, sort_order, is_published) VALUES
  ('unit_math_geometry_func', 'math', 10, 'Faiz, Funksiyalar və Həndəsə', 'Faiz və nisbət, üçbucaqlar və Pifaqor teoremi, funksiya anlayışına giriş', 3, 1);

-- -----------------------------------------------------------------------------
-- 2. MÖVZULAR (4 yeni mövzu: 2 riyaziyyat + 2 Azərbaycan dili)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO topics (id, unit_id, subject_id, title_az, slug, summary_az, foundation_grade, is_foundation_bridge, prerequisite_topic_ids_json, difficulty, estimated_minutes, dim_frequency, is_free_preview, sort_order, is_published) VALUES
  ('math_percentages_ratios', 'unit_math_geometry_func', 'math', 'Faiz, nisbət və tənasüb', 'math-percentages-ratios', 'Faiz hesablamaları, nisbət, tənasübün əsas xassəsi və DİM tipli məsələlər.', 6, 0, '["math_fractions"]', 1, 6, 3, 1, 1, 1),
  ('math_triangles_pythagoras', 'unit_math_geometry_func', 'math', 'Üçbucaqlar və Pifaqor teoremi', 'math-triangles-pythagoras', 'Üçbucağın bucaqları, düzbucaqlı üçbucaq, Pifaqor teoremi və sahə hesablanması.', 8, 0, '["math_powers_roots"]', 2, 7, 3, 1, 2, 1),
  ('az_verb_forms', 'unit_az_morphology_syntax', 'az_lang', 'Feil, zamanlar və təsriflənməyən formalar', 'az-verb-forms', 'Feilin zamanları, şəkilçiləri, məsdər, feli sifət və feli bağlama.', 6, 0, '["az_phonetics"]', 2, 6, 3, 1, 3, 1),
  ('az_complex_sentences', 'unit_az_morphology_syntax', 'az_lang', 'Tabesiz və tabeli mürəkkəb cümlələr', 'az-complex-sentences', 'Tabesiz mürəkkəb cümlələrin bağlayıcı növləri və budaq cümlələrin təyini.', 8, 0, '["az_sentence_members"]', 3, 6, 3, 1, 4, 1);

-- -----------------------------------------------------------------------------
-- 3.1 MİKRO-DƏRS KARTLARI - Faiz, nisbət və tənasüb (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_pct_01_concept',
    'math_percentages_ratios',
    'concept',
    'Faiz və nisbət nədir?',
    'Faiz bütövün yüzdə bir hissəsidir: 1% = 1/100 = 0,01.\n\n- 25% = 1/4, 50% = 1/2, 10% = 0,1.\n- Faizi onluq kəsrə çevirmək üçün 100-ə bölürük: 40% = 0,4.\n- Nisbət iki kəmiyyətin bölünməsidir: a : b = a/b.',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_pct_02_formula',
    'math_percentages_ratios',
    'formula',
    'Faiz və tənasüb düsturları',
    '- Ədədin p%-i: a · p / 100.\n- Hissənin faizi: hissə / tam · 100%.\n- Artım faizi: (yeni − köhnə) / köhnə · 100%.\n- Tənasüb: a/b = c/d olduqda a · d = b · c.',
    '["p% = p/100","a-nın p%-i = a · p / 100","a/b = c/d isə a · d = b · c"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_pct_03_example',
    'math_percentages_ratios',
    'example',
    'Nümunə: iki pilləli endirim',
    'Məsələ: 250 manatlıq mal əvvəlcə 20%, sonra qalan qiymətdən 10% endirimlə satıldı. Son qiymət neçə manatdır?\n\n1) 250 · 20% = 50, yeni qiymət 250 − 50 = 200 manat.\n\n2) 200 · 10% = 20, son qiymət 200 − 20 = 180 manat.\n\nNəticə: 180 manat. Endirimləri toplamaq (20% + 10% = 30%) səhv yoldur.',
    '["250 -20%-> 200 -10%-> 180"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_pct_04_checkpoint',
    'math_percentages_ratios',
    'checkpoint',
    'Sürətli yoxlama: faiz artımı',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"Məhsulun qiyməti 80 manatdan 92 manata qalxdı. Qiymət neçə faiz artıb?","options":[{"key":"A","text":"12%"},{"key":"B","text":"15%"},{"key":"C","text":"20%"},{"key":"D","text":"8%"}],"correctKey":"B","explanationAz":"Artım 92 − 80 = 12 manatdır. Faiz: 12 / 80 · 100% = 15%."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3.2 MİKRO-DƏRS KARTLARI - Üçbucaqlar və Pifaqor teoremi (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_tri_01_concept',
    'math_triangles_pythagoras',
    'concept',
    'Düzbucaqlı üçbucağın elementləri',
    'Düzbucaqlı üçbucaqda bir bucaq 90°-dir. Onun qarşısındakı ən uzun tərəf hipotenuz, digər iki tərəf katetdir.\n\n- Katetlər a və b, hipotenuz c.\n- İti bucaqların cəmi 90°-dir.\n- Üçbucağın daxili bucaqlarının cəmi 180°-dir.',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_tri_02_formula',
    'math_triangles_pythagoras',
    'formula',
    'Pifaqor teoremi və sahə',
    '- Pifaqor teoremi: a² + b² = c².\n- Katet: a = √(c² − b²).\n- Sahə: S = a · b / 2.\n- Perimetr: P = a + b + c.',
    '["a² + b² = c²","c = √(a² + b²)","S = a · b / 2"]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_tri_03_example',
    'math_triangles_pythagoras',
    'example',
    'Nümunə: Pifaqor üçlüyü',
    'Məsələ: katetləri 9 sm və 12 sm olan düzbucaqlı üçbucağın hipotenuzunu tapın.\n\n1) a² + b² = 81 + 144 = 225.\n\n2) c = √225 = 15 sm.\n\nYoxlama: 9, 12, 15 üçlüyü 3, 4, 5 üçlüyünün 3 mislidir.',
    '["√(9² + 12²) = √225 = 15"]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_tri_04_checkpoint',
    'math_triangles_pythagoras',
    'checkpoint',
    'Sürətli yoxlama: hipotenuz',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"Katetləri 7 sm və 24 sm olan düzbucaqlı üçbucağın hipotenuzunu tapın.","options":[{"key":"A","text":"25 sm"},{"key":"B","text":"31 sm"},{"key":"C","text":"26 sm"},{"key":"D","text":"24 sm"}],"correctKey":"A","explanationAz":"7² + 24² = 49 + 576 = 625, √625 = 25 sm. 7, 24, 25 Pifaqor üçlüyüdür."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3.3 MİKRO-DƏRS KARTLARI - Feil, zamanlar və təsriflənməyən formalar (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_verb_01_concept',
    'az_verb_forms',
    'concept',
    'Feil və onun iki forması',
    'Feil əşyanın hərəkətini, işini və ya vəziyyətini bildirir: yazmaq, getdi, oxuyur.\n\n- Təsriflənən feil şəxsə və zamana görə dəyişir: yazdım, yazırsan.\n- Təsriflənməyənlər dəyişmir: məsdər (yazmaq), feli sifət (yazan), feli bağlama (yazıb).',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_verb_02_tip',
    'az_verb_forms',
    'tip',
    'Zamanı şəkilçidən tanı',
    '- İndiki: -ır⁴, -maqda/-məkdə: yazır, yazmaqda.\n- Keçmiş: şühudi -dı⁴ (yazdım), nəqli -mış⁴ (yazmışam).\n- Gələcək: qəti -acaq² (yazacağam), qeyri-qəti -ar² (yazaram).',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_verb_03_example',
    'az_verb_forms',
    'example',
    'Nümunə: cümlədə feil formaları',
    'Cümlə: Uşaq qaçaraq evə getdi.\n\n- getdi: təsriflənən feil, şühudi keçmiş, tək 3-cü şəxs.\n- qaçaraq: feli bağlama, təsriflənmir, hərəkətin icra tərzini bildirir.',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_verb_04_checkpoint',
    'az_verb_forms',
    'checkpoint',
    'Sürətli yoxlama: feli bağlama',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"Aşağıdakı sözlərdən hansı feli bağlamadır?","options":[{"key":"A","text":"yazmaq"},{"key":"B","text":"yazan"},{"key":"C","text":"yazıb"},{"key":"D","text":"yazdı"}],"correctKey":"C","explanationAz":"Feli bağlama -ıb⁴, -araq², -anda², -madan² şəkilçiləri ilə düzəlir: yazıb. yazmaq məsdər, yazan feli sifət, yazdı təsriflənən feildir."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 3.4 MİKRO-DƏRS KARTLARI - Tabesiz və tabeli mürəkkəb cümlələr (4 kart)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (id, topic_id, card_type, title_az, body_markdown, latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order) VALUES
  (
    'card_comp_01_concept',
    'az_complex_sentences',
    'concept',
    'Mürəkkəb cümlə nədir?',
    'İki və ya daha çox sadə cümlədən düzələn cümlə mürəkkəb cümlədir.\n\n- Tabesiz: hissələr bərabərhüquqludur. Günəş batdı, hava qaraldı.\n- Tabeli: bir hissə digərinə tabe olur, baş və budaq cümlə yaranır. O dedi ki, sabah gələcək.',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_comp_02_tip',
    'az_complex_sentences',
    'tip',
    'Bağlayıcıdan cümlə növünü tanı',
    '- və, da/de: birləşdirici, tabesiz.\n- amma, lakin, ancaq: qarşılaşdırıcı, tabesiz.\n- ya...ya, yaxud: ayırıcı, tabesiz.\n- ki, çünki, əgər, üçün: tabeli, budaq cümlə yaradır.',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_comp_03_example',
    'az_complex_sentences',
    'example',
    'Nümunə: budaq cümlənin növü',
    'Cümlə: İmtahandan yaxşı keçmək üçün gecə-gündüz çalışırdı.\n\n- Baş cümlə: çalışırdı.\n- Budaq cümlə: imtahandan yaxşı keçmək üçün, məqsəd bildirir.\n- Növ: məqsəd zərflik budaq cümlə.',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_comp_04_checkpoint',
    'az_complex_sentences',
    'checkpoint',
    'Sürətli yoxlama: tabesiz cümlə',
    'Bunu 30 saniyəyə həll etməlisən:',
    '[]',
    '{"prompt":"Aşağıdakı cümlələrdən hansı tabesiz mürəkkəb cümlədir?","options":[{"key":"A","text":"Kitabı oxudum, sonra yatdım."},{"key":"B","text":"O dedi ki, sabah gələcək."},{"key":"C","text":"Əgər gəlsən, görüşərik."},{"key":"D","text":"Sənin aldığın kitab maraqlıdır."}],"correctKey":"A","explanationAz":"Burada iki bərabərhüquqlu sadə cümlə var, bağlayıcı yoxdur. Digər variantlarda ki və əgər bağlayıcıları budaq cümlə yaradır."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 4. DİM BURAXILIŞ SUALLARI (20 MCQ)
--    5 faiz/nisbət + 5 həndəsə + 5 feil formaları + 5 mürəkkəb cümlələr
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO questions (
  id, subject_id, topic_id, passage_id, grade, exam_stage, question_type, difficulty,
  is_diagnostic, diagnostic_tier, prompt_markdown, media_r2_key, options_json,
  correct_answer_json, solution_steps_json, distractor_notes_json, dim_points, is_verified, is_published
) VALUES
  (
    'q_p3_math_01',
    'math',
    'math_percentages_ratios',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    '240 manatlıq malın qiymətinə 15% endirim edildi. Malın yeni qiymətini tapın.',
    NULL,
    '[{"key":"A","text":"204 manat"},{"key":"B","text":"216 manat"},{"key":"C","text":"186 manat"},{"key":"D","text":"240 manat"},{"key":"E","text":"36 manat"}]',
    '{"key":"A"}',
    '["Endirimin məbləğini hesablayaq: 240 · 15 / 100 = 36 manat.","Endirim çıxılır, çünki qiymət azalır: 240 − 36 = 204 manat.","Nəticə 204 manatdır, düzgün cavab A variantıdır."]',
    '{"B":"216 cavabı endirimi çıxmaq əvəzinə toplamaqla alınır: 240 + 36.","C":"186 cavabında 240-ın 15%-i səhvən 54 götürülür.","D":"240 ilkin qiymətdir; endirim tətbiq edilməyib.","E":"36 yalnız endirimin məbləğidir, yeni qiymət deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_02',
    'math',
    'math_percentages_ratios',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Bir ədədin 40%-i 80-dir. Bu ədədin 75%-ni tapın.',
    NULL,
    '[{"key":"A","text":"120"},{"key":"B","text":"133,5"},{"key":"C","text":"150"},{"key":"D","text":"180"},{"key":"E","text":"200"}]',
    '{"key":"C"}',
    '["40% hissə 80-dirsə, tam ədədi tapaq: 80 / 0,4 = 200.","Ədədin 75%-i: 200 · 0,75 = 150.","Nəticə 150-dir, düzgün cavab C variantıdır."]',
    '{"A":"120 ədədin 60%-dir, 75% deyil.","B":"133,5 faizləri səhvən 40 + 75 kimi toplamaqdan alınır.","D":"180 ədədin 90%-dir.","E":"200 tam ədədin özüdür, sual onun 75%-ni istəyir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_03',
    'math',
    'math_percentages_ratios',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'İki ədədin nisbəti 3 : 5-dir, cəmi isə 96-dır. Böyük ədədi tapın.',
    NULL,
    '[{"key":"A","text":"36"},{"key":"B","text":"60"},{"key":"C","text":"48"},{"key":"D","text":"64"},{"key":"E","text":"56"}]',
    '{"key":"B"}',
    '["Nisbətin hissələrini toplayaq: 3 + 5 = 8 hissə.","Bir hissəyə düşən qiymət: 96 / 8 = 12.","Böyük ədəd 5 hissədir: 5 · 12 = 60.","Yoxlama: 3 · 12 + 5 · 12 = 36 + 60 = 96."]',
    '{"A":"36 kiçik ədəddir (3 hissə).","C":"48 cəmin yarısıdır, nisbət nəzərə alınmayıb.","D":"64 alınması üçün cəm 3 : 2 nisbətində bölünməlidir.","E":"56 hissə sayının səhv götürülməsindən yaranır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_04',
    'math',
    'math_percentages_ratios',
    NULL,
    10,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Məhsulun qiyməti əvvəlcə 20% artdı, sonra 20% azaldı. Son qiymət ilkin qiymətə nisbətən necə dəyişdi?',
    NULL,
    '[{"key":"A","text":"Dəyişmədi"},{"key":"B","text":"4% artdı"},{"key":"C","text":"2% azaldı"},{"key":"D","text":"4% azaldı"},{"key":"E","text":"40% azaldı"}]',
    '{"key":"D"}',
    '["İlkin qiyməti 100 manat qəbul edək.","20% artımdan sonra: 100 · 1,2 = 120 manat.","20% azalma yeni qiymətdən hesablanır: 120 · 0,8 = 96 manat.","Fərq 100 − 96 = 4 manat, yəni 4/100 = 4% azalma."]',
    '{"A":"Faizlər eyni olduğu üçün dəyişməz görünür, amma baza dəyişir.","B":"İşarə səhvi: son qiymət ilkin qiymətdən kiçikdir.","C":"2% faizlərin fərqindən (20 − 20) uydurulmuş cavabdır.","E":"40% iki faizin sadə toplanmasıdır, düzgün hesab deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_05',
    'math',
    'math_percentages_ratios',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'x/8 = 15/24 tənasübündən x-i tapın.',
    NULL,
    '[{"key":"A","text":"3"},{"key":"B","text":"4"},{"key":"C","text":"6"},{"key":"D","text":"7,5"},{"key":"E","text":"5"}]',
    '{"key":"E"}',
    '["Tənasübün əsas xassəsi: x · 24 = 8 · 15.","Sağ tərəfi hesablayaq: 8 · 15 = 120.","x = 120 / 24 = 5.","Yoxlama: 5/8 = 15/24, çünki hər iki kəsr 0,625-dir."]',
    '{"A":"3 tənasübün tərsinə yazılmasından alınır.","B":"4 orta hədlərin səhv yerdəyişməsindən yaranır.","C":"6 hesablamada 8 · 18 / 24 kimi səhv hasil götürüldükdə alınır.","D":"7,5 hədlərin nisbətinin əvəzinə cəminin bölünməsindən yaranır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_06',
    'math',
    'math_triangles_pythagoras',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Düzbucaqlı üçbucağın katetləri 6 sm və 8 sm-dir. Hipotenuzun uzunluğunu tapın.',
    NULL,
    '[{"key":"A","text":"12 sm"},{"key":"B","text":"10 sm"},{"key":"C","text":"14 sm"},{"key":"D","text":"9 sm"},{"key":"E","text":"48 sm"}]',
    '{"key":"B"}',
    '["Pifaqor teoremi: a² + b² = c².","Kvadratları toplayaq: 36 + 64 = 100.","c = √100 = 10 sm.","Yoxlama: 6, 8, 10 üçlüyü 3, 4, 5 üçlüyünün 2 mislidir."]',
    '{"A":"12 katetlərin cəmidir (6 + 8), hipotenuz deyil.","C":"14 katetlərin cəminə 2 əlavə etməklə alınır.","D":"9 orta qiymətdir, teorem tətbiq edilməyib.","E":"48 katetlərin hasilidir, kök çıxarılmayıb."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_07',
    'math',
    'math_triangles_pythagoras',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Düzbucaqlı üçbucağın hipotenuzu 13 sm, bir kateti 5 sm-dir. Digər kateti tapın.',
    NULL,
    '[{"key":"A","text":"8 sm"},{"key":"B","text":"6 sm"},{"key":"C","text":"18 sm"},{"key":"D","text":"12 sm"},{"key":"E","text":"7 sm"}]',
    '{"key":"D"}',
    '["Pifaqor teoremindən kateti çıxaraq: b² = c² − a².","b² = 169 − 25 = 144.","b = √144 = 12 sm.","Yoxlama: 5, 12, 13 Pifaqor üçlüyüdür."]',
    '{"A":"8 rəqəmlərin təxmini fərqindən yaranır.","B":"6 hesablamada 169 − 25 səhvən 36 götürüldükdə alınır.","C":"18 hipotenuzla katetin cəmidir (13 + 5).","E":"7 hipotenuzdan katetin çıxılmasıdır (13 − 5), kök deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_08',
    'math',
    'math_triangles_pythagoras',
    NULL,
    10,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Tərəfləri 9 sm, 12 sm və 15 sm olan üçbucaq hansı növdür?',
    NULL,
    '[{"key":"A","text":"Düzbucaqlı üçbucaq"},{"key":"B","text":"İti bucaqlı üçbucaq"},{"key":"C","text":"Küt bucaqlı üçbucaq"},{"key":"D","text":"Belə üçbucaq mövcud deyil"},{"key":"E","text":"Bərabərtərəfli üçbucaq"}]',
    '{"key":"A"}',
    '["Ən böyük tərəfin kvadratını kiçik tərəflərin kvadratları cəmi ilə müqayisə edək.","9² + 12² = 81 + 144 = 225.","15² = 225, yəni bərabərlik ödənir.","Bərabərlik olduğu üçün üçbucaq düzbucaqlıdır."]',
    '{"B":"İti bucaqlı üçbucaqda ən böyük tərəfin kvadratı cəmdən kiçik olmalıdır.","C":"Küt bucaqlı halda 15² cəmdən böyük olardı (məsələn 9, 12, 16).","D":"9 + 12 > 15 olduğu üçün üçbucaq bərabərsizliyi ödənir.","E":"Bərabərtərəfli üçbucaqda bütün tərəflər bərabərdir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_09',
    'math',
    'math_triangles_pythagoras',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Bərabəryanlı üçbucağın təpə bucağı 40°-dir. Oturaq bucaqlarından birini tapın.',
    NULL,
    '[{"key":"A","text":"50°"},{"key":"B","text":"60°"},{"key":"C","text":"70°"},{"key":"D","text":"80°"},{"key":"E","text":"140°"}]',
    '{"key":"C"}',
    '["Oturaq bucaqlar bərabərdir, cəmi 180° − 40° = 140°-dir.","Bir oturaq bucaq: 140° / 2 = 70°.","Yoxlama: 40° + 70° + 70° = 180°."]',
    '{"A":"50° təpə bucağı 80° götürüldükdə alınır.","B":"60° bütün bucaqlar bərabər sayıldıqda yaranır.","D":"80° oturaq bucağın ikiqatıdır.","E":"140° iki oturaq bucağın cəmidir, biri deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_math_10',
    'math',
    'math_triangles_pythagoras',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Düzbucaqlı üçbucağın katetləri 5 sm və 12 sm-dir. Üçbucağın sahəsini tapın.',
    NULL,
    '[{"key":"A","text":"60 sm²"},{"key":"B","text":"17 sm²"},{"key":"C","text":"34 sm²"},{"key":"D","text":"13 sm²"},{"key":"E","text":"30 sm²"}]',
    '{"key":"E"}',
    '["Düzbucaqlı üçbucağın sahəsi: S = a · b / 2, katetlər hündürlük rolundadır.","S = 5 · 12 / 2 = 60 / 2 = 30 sm².","Nəticə 30 sm²-dir, düzgün cavab E variantıdır."]',
    '{"A":"60 katetlərin hasilidir; ikiyə bölmək unudulub.","B":"17 katetlərin cəmidir (5 + 12).","C":"34 perimetrdir (5 + 12 + 13).","D":"13 hipotenuzun uzunluğudur, sahə deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_01',
    'az_lang',
    'az_verb_forms',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Aşağıdakı sözlərdən hansı feli sifətdir?',
    NULL,
    '[{"key":"A","text":"oxuyan"},{"key":"B","text":"oxumaq"},{"key":"C","text":"oxuyaraq"},{"key":"D","text":"oxudu"},{"key":"E","text":"oxuyur"}]',
    '{"key":"A"}',
    '["Feli sifət -an², -mış⁴, -acaq², -dıq⁴ şəkilçiləri ilə düzəlir və əlamət bildirir.","oxuyan sözü -an şəkilçisi ilə düzəlib, hansı? sualına cavab verir: oxuyan şagird.","Nəticə: oxuyan feli sifətdir, düzgün cavab A variantıdır."]',
    '{"B":"oxumaq məsdərdir, -maq şəkilçisi ilə düzəlib.","C":"oxuyaraq -araq şəkilçili feli bağlamadır.","D":"oxudu təsriflənən feilin şühudi keçmiş formasıdır.","E":"oxuyur təsriflənən feilin indiki zaman formasıdır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_02',
    'az_lang',
    'az_verb_forms',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Cümlədəki feilin zamanını müəyyən edin: Dünən kitabı axıradək oxudum.',
    NULL,
    '[{"key":"A","text":"İndiki zaman"},{"key":"B","text":"Qəti gələcək zaman"},{"key":"C","text":"Şühudi keçmiş zaman"},{"key":"D","text":"Nəqli keçmiş zaman"},{"key":"E","text":"Qeyri-qəti gələcək zaman"}]',
    '{"key":"C"}',
    '["Cümlədəki feil oxudum sözüdür: kök oxu-, şəkilçi -du.","-dı⁴ şəkilçisi şühudi keçmiş zamanı bildirir: gördüm, getdim, oxudum.","Dünən zərfliyi də keçmiş zamanı təsdiqləyir, cavab C variantıdır."]',
    '{"A":"İndiki zaman -ır⁴ və ya -maqda şəkilçisi ilə düzəlir: oxuyur, oxumaqda.","B":"Qəti gələcək -acaq² şəkilçisi ilə düzəlir: oxuyacağam.","D":"Nəqli keçmiş -mış⁴ şəkilçisi ilə düzəlir: oxumuşam.","E":"Qeyri-qəti gələcək -ar² şəkilçisi ilə düzəlir: oxuyaram."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_03',
    'az_lang',
    'az_verb_forms',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Aşağıdakı sözlərdən hansı məsdərdir?',
    NULL,
    '[{"key":"A","text":"yazan"},{"key":"B","text":"yazıb"},{"key":"C","text":"yazdı"},{"key":"D","text":"yazır"},{"key":"E","text":"yazmaq"}]',
    '{"key":"E"}',
    '["Məsdər feilin adlıq formasıdır, -maq² şəkilçisi ilə düzəlir və şəxsə görə dəyişmir.","yazmaq sözü -maq şəkilçisi ilə düzəlib, nə etmək? sualına cavab verir.","Nəticə: yazmaq məsdərdir, düzgün cavab E variantıdır."]',
    '{"A":"yazan feli sifətdir (-an şəkilçisi).","B":"yazıb feli bağlamadır (-ıb şəkilçisi).","C":"yazdı təsriflənən feilin şühudi keçmiş formasıdır.","D":"yazır təsriflənən feilin indiki zaman formasıdır."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_04',
    'az_lang',
    'az_verb_forms',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Cümlədəki feli bağlamanı göstərin: Uşaq qaçaraq evə getdi.',
    NULL,
    '[{"key":"A","text":"uşaq"},{"key":"B","text":"qaçaraq"},{"key":"C","text":"evə"},{"key":"D","text":"getdi"},{"key":"E","text":"evə getdi"}]',
    '{"key":"B"}',
    '["Feli bağlama -ıb⁴, -araq², -anda², -madan² şəkilçiləri ilə düzəlir və əlavə hərəkəti bildirir.","qaçaraq sözü -araq şəkilçisi ilə düzəlib, necə? sualına cavab verir.","getdi isə əsas təsriflənən feildir, cavab B variantıdır."]',
    '{"A":"uşaq cümlənin mübtədasıdır, isimdir.","C":"evə yerlik halda isimdir, zərflikdir.","D":"getdi cümlənin xəbəri, təsriflənən feildir.","E":"evə getdi xəbər qrupudur, feli bağlama deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_05',
    'az_lang',
    'az_verb_forms',
    NULL,
    10,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Cümlədəki feilin zamanını müəyyən edin: Sabah sizə zəng edərəm.',
    NULL,
    '[{"key":"A","text":"İndiki zaman"},{"key":"B","text":"Şühudi keçmiş zaman"},{"key":"C","text":"Qəti gələcək zaman"},{"key":"D","text":"Qeyri-qəti gələcək zaman"},{"key":"E","text":"Nəqli keçmiş zaman"}]',
    '{"key":"D"}',
    '["Cümlədəki feil edərəm sözüdür: kök et-, şəkilçi -ər.","-ar² şəkilçisi qeyri-qəti gələcək zamanı bildirir: gedərəm, yazaram.","Qəti gələcək -acaq² ilə düzəlir: edəcəyəm. Cavab D variantıdır."]',
    '{"A":"İndiki zaman -ır⁴ şəkilçisi ilə düzəlir: edirəm.","B":"Şühudi keçmiş -dı⁴ şəkilçisi ilə düzəlir: etdim.","C":"Qəti gələcək edəcəyəm formasıdır; -acaq² şəkilçisi ilə qarışdırılır.","E":"Nəqli keçmiş -mış⁴ şəkilçisi ilə düzəlir: etmişəm."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_06',
    'az_lang',
    'az_complex_sentences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Aşağıdakı cümlələrdən hansı tabeli mürəkkəb cümlədir?',
    NULL,
    '[{"key":"A","text":"Hava soyudu, küçələr boşaldı."},{"key":"B","text":"Yağış yağdı və torpaq islandı."},{"key":"C","text":"O, imtahandan keçəcəyinə inanırdı."},{"key":"D","text":"Günəş çıxdı, amma hava soyuq idi."},{"key":"E","text":"Tez gəl, gecikmə."}]',
    '{"key":"C"}',
    '["Tabeli mürəkkəb cümlədə baş cümlə və ona tabe olan budaq cümlə olur.","C variantında baş cümlə O inanırdı, budaq cümlə isə imtahandan keçəcəyinə hissəsidir (tamamlıq budaq cümlə).","Digər variantlarda hissələr bərabərhüquqludur, yəni tabesizdir. Cavab C variantıdır."]',
    '{"A":"Hissələr bərabərhüquqludur, bağlayıcısız tabesiz cümlədir.","B":"və bağlayıcısı ilə düzələn tabesiz mürəkkəb cümlədir.","D":"amma bağlayıcılı qarşılaşdırıcı tabesiz cümlədir.","E":"İki bərabərhüquqlu hissədən ibarət tabesiz cümlədir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_07',
    'az_lang',
    'az_complex_sentences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Cümlədəki budaq cümlənin növünü müəyyən edin: Sənin gəldiyin kənd çox gözəldir.',
    NULL,
    '[{"key":"A","text":"Təyin budaq cümlə"},{"key":"B","text":"Mübtəda budaq cümlə"},{"key":"C","text":"Xəbər budaq cümlə"},{"key":"D","text":"Tamamlıq budaq cümlə"},{"key":"E","text":"Zərflik budaq cümlə"}]',
    '{"key":"A"}',
    '["Budaq cümlə sənin gəldiyin hissəsidir və baş cümlədəki kənd isminin əlamətini bildirir.","Hansı kənd? sualına cavab verən hissə təyin budaq cümlədir.","Nəticə: təyin budaq cümlə, cavab A variantıdır."]',
    '{"B":"Mübtəda budaq cümlə baş cümlədə mübtəda vəzifəsində olur: Kim gəlsə, o haqlıdır.","C":"Xəbər budaq cümlə baş cümlədə xəbər vəzifəsində olur: Sən nə oxusan, onu da cavablandırırsan.","D":"Tamamlıq budaq cümlə kim? nə? suallarına cavab verir.","E":"Zərflik budaq cümlə zaman, səbəb, məqsəd kimi halları bildirir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_08',
    'az_lang',
    'az_complex_sentences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Aşağıdakı cümlələrdən hansı bağlayıcısız tabesiz mürəkkəb cümlədir?',
    NULL,
    '[{"key":"A","text":"Günəş batdı, amma hava isti qaldı."},{"key":"B","text":"Ya gələcək, ya zəng edəcək."},{"key":"C","text":"O gəldi və hamı sevindi."},{"key":"D","text":"Günəş batdı, hava qaraldı."},{"key":"E","text":"Hava soyuq olduğundan çölə çıxmadıq."}]',
    '{"key":"D"}',
    '["Bağlayıcısız tabesiz cümlədə hissələr yalnız intonasiya ilə birləşir.","D variantında iki bərabərhüquqlu hissə var, bağlayıcı işlənmir: Günəş batdı, hava qaraldı.","Cavab D variantıdır."]',
    '{"A":"amma qarşılaşdırıcı bağlayıcıdır, yəni bağlayıcılı tabesiz cümlədir.","B":"ya...ya ayırıcı bağlayıcısı işlənib.","C":"və birləşdirici bağlayıcıdır.","E":"-dığından şəkilçisi ilə düzələn tabeli mürəkkəb cümlədir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_09',
    'az_lang',
    'az_complex_sentences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Cümlədəki budaq cümlənin növünü müəyyən edin: İmtahandan yaxşı keçmək üçün gecə-gündüz çalışırdı.',
    NULL,
    '[{"key":"A","text":"Zaman zərflik budaq cümlə"},{"key":"B","text":"Səbəb zərflik budaq cümlə"},{"key":"C","text":"Şərt zərflik budaq cümlə"},{"key":"D","text":"Güzəşt zərflik budaq cümlə"},{"key":"E","text":"Məqsəd zərflik budaq cümlə"}]',
    '{"key":"E"}',
    '["Budaq cümlə imtahandan yaxşı keçmək üçün hissəsidir.","Nə məqsədlə? sualına cavab verir, deməli məqsəd bildirir.","Nəticə: məqsəd zərflik budaq cümlə, cavab E variantıdır."]',
    '{"A":"Zaman budaq cümlə nə vaxt? sualına cavab verir: gələndə.","B":"Səbəb budaq cümlə niyə? sualına cavab verir: çünki, ona görə ki.","C":"Şərt budaq cümlə əgər bağlayıcısı ilə düzəlir.","D":"Güzəşt budaq cümlə -sa da şəkilçisi ilə düzəlir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p3_az_10',
    'az_lang',
    'az_complex_sentences',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Cümlədəki budaq cümlənin növünü müəyyən edin: Əgər tez gəlsən, səninlə danışaram.',
    NULL,
    '[{"key":"A","text":"Səbəb zərflik budaq cümlə"},{"key":"B","text":"Şərt zərflik budaq cümlə"},{"key":"C","text":"Məqsəd zərflik budaq cümlə"},{"key":"D","text":"Zaman zərflik budaq cümlə"},{"key":"E","text":"Nəticə zərflik budaq cümlə"}]',
    '{"key":"B"}',
    '["Budaq cümlə əgər tez gəlsən hissəsidir, baş cümlə səninlə danışaram.","əgər bağlayıcısı və -sən şəkilçisi birlikdə şərt mənası yaradır.","Nəticə: şərt zərflik budaq cümlə, cavab B variantıdır."]',
    '{"A":"Səbəb budaq cümlə çünki, ona görə ki bağlayıcıları ilə düzəlir.","C":"Məqsəd budaq cümlə üçün, deyə sözləri ilə düzəlir.","D":"Zaman budaq cümlə -anda², -dıqda² şəkilçiləri ilə düzəlir.","E":"Nəticə budaq cümlə elə...ki quruluşu ilə düzəlir."}',
    1.0,
    1,
    1
  );

