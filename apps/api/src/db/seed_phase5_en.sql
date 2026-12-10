-- =============================================================================
-- BilikLab - Phase 5 English Expansion (Quantifiers & Subject-Verb Agreement,
-- Reading Comprehension passages) + Tusi verified knowledge pack v3
-- (Idempotent: INSERT OR IGNORE / INSERT OR REPLACE)
-- =============================================================================
-- Execution order:
--   1) drizzle/0000_init.sql .. drizzle/0006_tusi_runtime_settings.sql
--   2) src/db/seed.sql
--   3) src/db/seed_expansion.sql
--   4) src/db/seed_phase3_math_az.sql
--   5) src/db/seed_phase3_english_exam.sql
--   6) src/db/seed_knowledge_dim_v1.sql
--   7) src/db/seed_phase4_en.sql
--   8) src/db/seed_phase5_en.sql (this file)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TOPICS (2 new published English topics)
--    unit_en_grammar_core : sort_order 4
--    unit_en_reading_usage: sort_order 7
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO topics (
  id, unit_id, subject_id, title_az, slug, summary_az, foundation_grade,
  is_foundation_bridge, prerequisite_topic_ids_json, difficulty,
  estimated_minutes, dim_frequency, is_free_preview, sort_order, is_published
) VALUES
  (
    'en_quantifiers_agreement',
    'unit_en_grammar_core',
    'english',
    'Quantifiers & Subject-Verb Agreement',
    'en-quantifiers-agreement',
    'Miqdar sözləri (some, any, much, many, a few, a little) və mübtəda ilə felin uzlaşması: kollektiv isimlər, each, neither ... nor, a number of.',
    9,
    0,
    '["en_articles_pronouns"]',
    2,
    7,
    3,
    0,
    4,
    1
  ),
  (
    'en_reading_comprehension',
    'unit_en_reading_usage',
    'english',
    'Reading Comprehension (Oxuyub-anlama)',
    'en-reading-comprehension',
    'DİM İngilis dili mətnləri: əsas fikir, detal, true/false, kontekstdə sinonim və nəticə çıxarma sualları üçün oxu strategiyaları.',
    10,
    0,
    '["en_relative_clauses"]',
    3,
    8,
    3,
    0,
    7,
    1
  );

-- -----------------------------------------------------------------------------
-- 2. PASSAGES (2 original DİM-style English reading passages)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO passages (
  id, subject_id, passage_type, title_az, content_markdown,
  audio_r2_key, media_r2_key, created_at
) VALUES
  (
    'passage_p5_en_01',
    'english',
    'reading',
    'The History of Tea Culture (Çay mədəniyyətinin tarixi)',
    'Tea is the second most popular drink in the world after water, and its story began more than four thousand years ago in China. According to legend, an emperor was resting under a tree while his servant boiled water. A few leaves fell into the pot, and the ruler enjoyed the new taste so much that he asked for the same drink again.

For centuries tea remained a valuable product. It was pressed into bricks and used as money in parts of Asia. When traders carried it to Europe in the seventeenth century, only rich families could afford it, because a single kilogram cost as much as a small house. Later, faster ships and larger plantations brought prices down, and tea became an everyday habit in Britain, Russia and the Middle East.

Today people drink about two billion cups of tea every day. Scientists say the drink contains substances that help the heart, although too much sugar can cancel these benefits. Tea culture also reminds us that a simple accident can change the habits of the whole world.',
    NULL,
    NULL,
    '2026-12-11T09:00:00Z'
  ),
  (
    'passage_p5_en_02',
    'english',
    'reading',
    'How Bees Navigate (Arılar necə yol tapır)',
    'A honeybee can fly several kilometres from its hive and still return to the same small entrance. How does such a tiny insect find its way?

Bees use three main tools. First, they follow the position of the sun, and they can even correct for its movement during the day. Second, they remember landmarks such as trees, rivers and buildings around the hive. Third, they sense the magnetic field of the Earth, which helps them when the sky is cloudy.

When a bee discovers a field of flowers, it returns home and performs a special dance. The direction of the dance shows the path relative to the sun, and the length of the movement tells the other workers how far they must travel. Studies have shown that this simple communication is surprisingly accurate.

Sadly, bee populations are falling in many countries because of pesticides and the loss of wild flowers. Since about one third of our food depends on pollination, protecting these small navigators is not only a question of nature but also of human survival.',
    NULL,
    NULL,
    '2026-12-11T09:00:00Z'
  );

-- -----------------------------------------------------------------------------
-- 3. LESSON CARDS (8 short cards: 4 per topic -> concept, tip, example, checkpoint)
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO lesson_cards (
  id, topic_id, card_type, title_az, body_markdown,
  latex_formulas_json, checkpoint_json, media_r2_key, audio_r2_key, sort_order
) VALUES
  -- Topic 1: en_quantifiers_agreement
  (
    'card_quant_01',
    'en_quantifiers_agreement',
    'concept',
    'some, any, much, many: miqdar sözləri',
    '- **some** -> təsdiq cümləsində və nəzakətli təklifdə: *I have **some** questions.* / *Would you like **some** tea?*\n- **any** -> inkar və sual cümləsində: *I don''t have **any** money.* / *Do you have **any** pens?*\n- **many** -> sayılan isimlərlə: *many students*, **much** -> sayılmayan isimlərlə: *much water*\n- **a few** -> sayılan, **a little** -> sayılmayan: *a few books*, *a little time*',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_quant_02',
    'en_quantifiers_agreement',
    'tip',
    'DİM tələsi: mübtəda ilə felin uzlaşması',
    '- **everyone, everybody, someone, nobody, each** -> tək fel: *Everyone **is** ready.* / *Each of the students **has** a dictionary.*\n- **news, physics, mathematics** -> tək: *The news **was** surprising.*\n- **police, people, cattle** -> cəm fel: *The police **are** investigating the case.*\n- **a number of** + cəm isim -> cəm fel; **the number of** -> tək fel: *A number of students **were** absent.* / *The number of students **is** growing.*\n- **neither ... nor / either ... or** -> fel yaxın mübtədaya uyğunlaşır: *Neither the teacher nor the students **were** late.*',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_quant_03',
    'en_quantifiers_agreement',
    'example',
    'DİM tipli nümunə: miqdar və uzlaşma',
    '**1.** *There isn''t **much** milk left in the fridge.* (sayılmayan isim)\n**2.** *Only **a few** of my friends came to the party.* (sayılan isim)\n**3.** *Each of the participants **is** responsible for his own report.* (each -> tək)\n**4.** *Neither of the answers **is** correct.* (neither -> tək)',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_quant_04',
    'en_quantifiers_agreement',
    'checkpoint',
    'Sürətli yoxlama: Quantifiers & Agreement',
    'Düzgün feli seç:',
    '[]',
    '{"prompt":"Neither the manager nor the employees ... satisfied with the new plan.","options":[{"key":"A","text":"was"},{"key":"B","text":"is"},{"key":"C","text":"were"},{"key":"D","text":"has been"}],"correctKey":"C","explanationAz":"neither ... nor quruluşunda fel nor-dan sonra gələn yaxın mübtədaya uyğunlaşır. employees cəmdir, ona görə were düzgündür."}',
    NULL,
    NULL,
    4
  ),

  -- Topic 2: en_reading_comprehension
  (
    'card_enread_01',
    'en_reading_comprehension',
    'concept',
    'Mətnlə işin dörd addımı',
    '- Əvvəl sualı oxu, sonra mətnə keç: nə axtardığını bilmək vaxt qazandırır.\n- Hər abzasın ilk cümləsini vurğula: əsas fikir çox vaxt orada verilir.\n- Naməlum sözü dərhal tərcümə etməyə çalışma, kontekstdən mənasını təxmin et.\n- Cavabı mətnin eyni sözləri ilə deyil, eyni mənası ilə yoxla.',
    '[]',
    NULL,
    NULL,
    NULL,
    1
  ),
  (
    'card_enread_02',
    'en_reading_comprehension',
    'tip',
    'DİM tələləri: həddindən artıq cavab və yanlış detal',
    '- **always, never, all, only** kimi kəskin sözlər olan variantlar çox vaxt yanlışdır.\n- Variant mətndəki sözü ehtiva edir, amma mənası uyğun gəlmirsə, bu tələdir.\n- True / False sualında mətn susursa, cavab False deyil, Not given ola bilər.\n- Detal sualının cavabı mətndə birbaşa yazılır, nəticə sualında isə məntiqi davam tələb olunur.',
    '[]',
    NULL,
    NULL,
    NULL,
    2
  ),
  (
    'card_enread_03',
    'en_reading_comprehension',
    'example',
    'Kontekstdə sinonim necə tapılır?',
    'Mətn: *Prices fell sharply after the new factory opened.*\nSual: *The word "sharply" is closest in meaning to ...*\n- Ətrafdakı sözlərə bax: **fell** azalmanı göstərir, **sharply** isə azalmanın sürətini.\n- Variantı mətn cümləsi ilə yoxla: *Prices fell quickly and by a large amount.*\n- Nəticə: **sharply = suddenly and by a large amount**.',
    '[]',
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'card_enread_04',
    'en_reading_comprehension',
    'checkpoint',
    'Sürətli yoxlama: Reading Comprehension',
    'Mətn: Many cities now plant trees on roofs to cool buildings in summer. Hansı nəticə ən yaxşı çıxarılır?',
    '[]',
    '{"prompt":"Many cities now plant trees on roofs to cool buildings in summer.","options":[{"key":"A","text":"Roof gardens are always cheaper than air conditioners."},{"key":"B","text":"Trees on roofs can lower the temperature inside buildings."},{"key":"C","text":"All cities have removed their air conditioners."},{"key":"D","text":"Trees grow faster on roofs than on the ground."}],"correctKey":"B","explanationAz":"Mətndə to cool buildings ifadəsi var, yəni ağaclar binanın temperaturunu aşağı sala bilər. A, C və D variantları nə mətndə verilir, nə də məntiqi davam kimi çıxarılır."}',
    NULL,
    NULL,
    4
  );

-- -----------------------------------------------------------------------------
-- 4. QUESTIONS (16 verified DİM Buraxılış MCQ: q_p5_en_01 .. q_p5_en_16)
--    q_p5_en_01..06: en_quantifiers_agreement (2 easy, 2 medium, 2 hard)
--    q_p5_en_07..11: en_reading_comprehension / passage_p5_en_01
--    q_p5_en_12..16: en_reading_comprehension / passage_p5_en_02
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO questions (
  id, subject_id, topic_id, passage_id, grade, exam_stage, question_type, difficulty,
  is_diagnostic, diagnostic_tier, prompt_markdown, media_r2_key, options_json,
  correct_answer_json, solution_steps_json, distractor_notes_json, dim_points, is_verified, is_published
) VALUES
  -- en_quantifiers_agreement: easy
  (
    'q_p5_en_01',
    'english',
    'en_quantifiers_agreement',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*There are ... students in the hall today.*',
    NULL,
    '[{"key":"A","text":"much"},{"key":"B","text":"many"},{"key":"C","text":"a little"},{"key":"D","text":"a great deal of"},{"key":"E","text":"much of"}]',
    '{"key":"B"}',
    '["Təyin olunan isim \"students\" sayılan isimdir (cəm).", "Sayılan isimlərlə \"many\" işlənir: many students.", "Düzgün cümlə: There are many students in the hall today."]',
    '{"A":"\"much\" yalnız sayılmayan isimlərlə işlənir (much water).","C":"\"a little\" sayılmayan isimlər üçündür (a little time).","D":"\"a great deal of\" sayılmayan isimlərlə gəlir.","E":"\"much of\" cümlədə təyinedici kimi bu quruluşa uyğun deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_02',
    'english',
    'en_quantifiers_agreement',
    NULL,
    9,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Choose the correct option:\n*There isn''t ... sugar left in the bowl.*',
    NULL,
    '[{"key":"A","text":"many"},{"key":"B","text":"a few"},{"key":"C","text":"much"},{"key":"D","text":"several"},{"key":"E","text":"a number of"}]',
    '{"key":"C"}',
    '["Cümlə inkardır (isn''t) və isim \"sugar\" sayılmayan isimdir.", "İnkar cümləsində sayılmayan isimlə \"much\" işlənir: isn''t much sugar.", "Düzgün cümlə: There isn''t much sugar left in the bowl."]',
    '{"A":"\"many\" sayılan isimlərlə işlənir (many students).","B":"\"a few\" sayılan isimlər üçündür (a few books).","D":"\"several\" yalnız sayılan isimlərlə gəlir.","E":"\"a number of\" cəm sayılan isim tələb edir."}',
    1.0,
    1,
    1
  ),
  -- en_quantifiers_agreement: medium
  (
    'q_p5_en_03',
    'english',
    'en_quantifiers_agreement',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*Each of the participants ... responsible for his own report.*',
    NULL,
    '[{"key":"A","text":"are"},{"key":"B","text":"were"},{"key":"C","text":"have been"},{"key":"D","text":"is"},{"key":"E","text":"be"}]',
    '{"key":"D"}',
    '["Mübtəda \"each of the participants\" quruluşudur; \"each\" həmişə tək sayılır.", "Tək mübtəda tək fel tələb edir: each ... is.", "Düzgün cümlə: Each of the participants is responsible for his own report."]',
    '{"A":"\"each\" tək olduğu üçün cəm fel (are) səhvdir.","B":"\"were\" cəm və keçmiş zaman formasıdır, cümlə indiki zamandadır.","C":"\"have been\" cəm mübtəda tələb edir.","E":"Yalın \"be\" forması burada fel kimi işlənə bilməz."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_04',
    'english',
    'en_quantifiers_agreement',
    NULL,
    10,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Choose the correct option:\n*Neither the driver nor the passengers ... injured in the accident.*',
    NULL,
    '[{"key":"A","text":"was"},{"key":"B","text":"were"},{"key":"C","text":"is"},{"key":"D","text":"has been"},{"key":"E","text":"has"}]',
    '{"key":"B"}',
    '["\"neither ... nor\" quruluşunda fel nor-dan sonra gələn yaxın mübtədaya uyğunlaşır.", "Yaxın mübtəda \"the passengers\" cəmdir, ona görə cəm fel lazımdır.", "Düzgün cümlə: Neither the driver nor the passengers were injured in the accident."]',
    '{"A":"\"was\" tək mübtəda üçündür, yaxın mübtəda isə cəmdir.","C":"\"is\" həm təkdir, həm də hadisə keçmişdə baş verib.","D":"\"has been\" tək mübtəda tələb edir.","E":"\"has\" köməkçi fel kimi passive quruluşu yaratmır."}',
    1.0,
    1,
    1
  ),
  -- en_quantifiers_agreement: hard
  (
    'q_p5_en_05',
    'english',
    'en_quantifiers_agreement',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*A number of new schools ... built in the region last year, and the number of pupils ... increasing quickly.*',
    NULL,
    '[{"key":"A","text":"was / are"},{"key":"B","text":"were / is"},{"key":"C","text":"were / are"},{"key":"D","text":"was / is"},{"key":"E","text":"has been / were"}]',
    '{"key":"B"}',
    '["\"a number of\" + cəm isim cəm fel tələb edir: A number of schools were built.", "\"the number of\" isə vahid miqdar bildirir və tək feldən sonra gəlir: The number of pupils is increasing.", "Düzgün variant: were / is."]',
    '{"A":"Birinci boşluqda \"a number of\" cəm fel tələb edir.","C":"İkinci boşluqda \"the number of\" tək feldən sonra gəlir.","D":"Birinci boşluqda tək fel səhvdir.","E":"\"has been\" cümlədəki keçmiş zaman mənasına uyğun deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_06',
    'english',
    'en_quantifiers_agreement',
    NULL,
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Choose the correct option:\n*Both the teacher and the students ... that the exam was too difficult, but neither the headmaster nor the inspector ... willing to change the date.*',
    NULL,
    '[{"key":"A","text":"thinks / were"},{"key":"B","text":"think / was"},{"key":"C","text":"thinks / was"},{"key":"D","text":"think / were"},{"key":"E","text":"think / is"}]',
    '{"key":"B"}',
    '["\"both ... and\" iki mübtədanı birləşdirir və cəm fel tələb edir: Both the teacher and the students think.", "\"neither ... nor\" quruluşunda fel yaxın mübtədaya uyğunlaşır; \"the inspector\" təkdir: neither ... nor the inspector was.", "Düzgün variant: think / was."]',
    '{"A":"Birinci boşluqda cəm fel lazımdır, ikincidə isə tək fel.","C":"Birinci boşluqda \"both ... and\" cəm fel tələb edir.","D":"İkinci boşluqda yaxın mübtəda tək olduğu üçün \"were\" səhvdir.","E":"Cümlə keçmiş zamandadır (was too difficult), ona görə \"is\" uyğun deyil."}',
    1.0,
    1,
    1
  ),

  -- passage_p5_en_01: The History of Tea Culture
  (
    'q_p5_en_07',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_01',
    11,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Read the passage "The History of Tea Culture" and answer the question.\nWhat is the passage mainly about?',
    NULL,
    '[{"key":"A","text":"The reasons why Britain imports tea today"},{"key":"B","text":"The history and worldwide importance of tea"},{"key":"C","text":"How scientists measure the quality of tea"},{"key":"D","text":"The daily life of a Chinese emperor"},{"key":"E","text":"Why coffee is more popular than tea"}]',
    '{"key":"B"}',
    '["Mətn çayın Çində yaranmasından, Avropaya gəlişindən və bugünkü əhəmiyyətindən danışır.", "Bütün üç abzası əhatə edən ümumi fikir yalnız B variantındadır.", "Yalnız bir abzasın detalını verən variantlar əsas fikir sayılmır (A, C, D)."]',
    '{"A":"İdxal mövzusu mətndə yalnız qismən toxunulur, əsas fikir deyil.","C":"Çayın keyfiyyətinin ölçülməsi mətndə heç xatırlanmır.","D":"İmperator mətndə yalnız bir rəvayət kimi verilir, mövzu deyil.","E":"Qəhvə ilə müqayisə mətndə yoxdur; deyilir ki, çay sudan sonra ikinci yerdədir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_08',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_01',
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Read the passage "The History of Tea Culture" and choose the TRUE statement.',
    NULL,
    '[{"key":"A","text":"Tea has always been cheap in Europe."},{"key":"B","text":"Tea was never used as money anywhere."},{"key":"C","text":"Traders brought tea to Europe in the seventeenth century."},{"key":"D","text":"People drink about two million cups of tea every day."},{"key":"E","text":"Adding sugar makes tea more healthy."}]',
    '{"key":"C"}',
    '["Mətnin ikinci abzasında deyilir: When traders carried it to Europe in the seventeenth century.", "Digər variantlar mətnlə ziddiyyət təşkil edir və ya rəqəmi səhv verir.", "Düzgün cavab C-dir."]',
    '{"A":"Mətn deyir ki, əvvəlcə yalnız varlı ailələr ala bilirdi, yəni çay baha idi.","B":"Mətnə görə çay Asiyanın bir hissəsində pul kimi istifadə olunurdu.","D":"Mətndə two billion cups deyilir, two million deyil.","E":"Mətn deyir ki, çox şəkər faydalı təsirləri aradan qaldıra bilər."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_09',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_01',
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Read the passage "The History of Tea Culture". The word "afford" in the second paragraph is closest in meaning to ...',
    NULL,
    '[{"key":"A","text":"produce in large amounts"},{"key":"B","text":"have enough money for"},{"key":"C","text":"refuse to buy"},{"key":"D","text":"carry from place to place"},{"key":"E","text":"pay attention to"}]',
    '{"key":"B"}',
    '["Cümlədə deyilir ki, yalnız varlı ailələr çayı ala bilirdi, çünki qiymət çox yüksək idi.", "Bu kontekstdə \"afford\" \"pulu çatmaq, ala bilmək\" mənasındadır.", "Düzgün qarşılıq: have enough money for."]',
    '{"A":"\"produce\" istehsal etmək deməkdir, cümlədə istehsaldan danışılmır.","C":"Mətn əksini deyir: insanlar almaq istəyirdi, sadəcə pulu çatmırdı.","D":"Bu, \"carry\" felinin mənasıdır.","E":"\"pay attention to\" diqqət yetirmək deməkdir, alışla bağlı deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_10',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_01',
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Read the passage "The History of Tea Culture". According to the passage, why did tea become cheaper in Europe?',
    NULL,
    '[{"key":"A","text":"Emperors sent it to Europe as a gift."},{"key":"B","text":"Doctors recommended it to every family."},{"key":"C","text":"It started to grow in European gardens."},{"key":"D","text":"Faster ships and larger plantations reduced prices."},{"key":"E","text":"Sugar became cheaper than tea."}]',
    '{"key":"D"}',
    '["İkinci abzasda deyilir: Later, faster ships and larger plantations brought prices down.", "Yəni ucuzlaşmanın səbəbi daşıma sürəti və istehsal həcminin artmasıdır.", "Düzgün cavab D-dir."]',
    '{"A":"Hədiyyə mövzusu mətndə yoxdur.","B":"Həkimlərin tövsiyəsi heç xatırlanmır.","C":"Mətn Avropada plantasiya deyil, daha böyük plantasiyalar və sürətli gəmilər qeyd edir.","E":"Şəkərin qiyməti mətndə müqayisə olunmur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_11',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_01',
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Read the passage "The History of Tea Culture". What can be inferred from the last paragraph?',
    NULL,
    '[{"key":"A","text":"Tea contains no useful substances at all."},{"key":"B","text":"Sweetened tea may be less healthy than plain tea."},{"key":"C","text":"Scientists have stopped studying tea."},{"key":"D","text":"Tea culture has disappeared in Asia."},{"key":"E","text":"Two billion cups are drunk only in Britain."}]',
    '{"key":"B"}',
    '["Son abzasda deyilir ki, çayda ürəyə faydalı maddələr var, lakin çox şəkər bu faydaları aradan qaldırır.", "Buradan məntiqi nəticə: şəkərli çay sade çaydan daha az faydalı ola bilər.", "Düzgün cavab B-dir."]',
    '{"A":"Mətn əksini deyir: substances that help the heart.","C":"Mətndə alimlərin araşdırmanı dayandırması barədə heç nə yoxdur.","D":"Mətn çay mədəniyyətinin davam etdiyini göstərir.","E":"İki milyard fincan bütün dünyaya aiddir, yalnız Britaniyaya deyil."}',
    1.0,
    1,
    1
  ),

  -- passage_p5_en_02: How Bees Navigate
  (
    'q_p5_en_12',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_02',
    11,
    'buraxilis',
    'mcq',
    1,
    0,
    NULL,
    'Read the passage "How Bees Navigate" and answer the question.\nThe passage is mainly about ...',
    NULL,
    '[{"key":"A","text":"the reasons why honey is expensive"},{"key":"B","text":"how bees find their way and why they need protection"},{"key":"C","text":"the history of beekeeping in Europe"},{"key":"D","text":"the diseases of wild flowers"},{"key":"E","text":"how to build a modern hive"}]',
    '{"key":"B"}',
    '["Mətn arıların günəş, relyef və maqnit sahəsi ilə yol tapmasını və rəqsin mənasını izah edir.", "Son abzas isə arıların azalması və onların qorunmasının vacibliyindən danışır.", "Bu iki hissəni birləşdirən ümumi fikir B variantındadır."]',
    '{"A":"Balın qiyməti mətndə müzakirə olunmur.","C":"Arıçılıq tarixi mətndə yoxdur.","D":"Mətndə vəhşi çiçəklərin itməsindən danışılır, xəstəliklərindən deyil.","E":"Pətəyin qurulması mətndə təsvir edilmir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_13',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_02',
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Read the passage "How Bees Navigate" and choose the TRUE statement.',
    NULL,
    '[{"key":"A","text":"Bees cannot use the position of the sun."},{"key":"B","text":"Bees never rely on landmarks."},{"key":"C","text":"The dance shows the direction and the distance to the flowers."},{"key":"D","text":"Pesticides have no effect on bee populations."},{"key":"E","text":"Most human food depends on wind pollination."}]',
    '{"key":"C"}',
    '["Mətn deyir: the direction of the dance shows the path relative to the sun, and the length of the movement tells how far they must travel.", "Yəni rəqs həm istiqaməti, həm də məsafəni bildirir.", "Düzgün cavab C-dir."]',
    '{"A":"Mətnin ikinci abzasında deyilir ki, arılar günəşin mövqeyini izləyir.","B":"Mətn relyefləri (ağac, çay, bina) ikinci vasitə kimi göstərir.","D":"Mətn pesticidləri arıların azalmasının səbəbi kimi göstərir.","E":"Mətndə about one third of our food depends on pollination deyilir, külək tozlanması deyil."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_14',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_02',
    11,
    'buraxilis',
    'mcq',
    2,
    0,
    NULL,
    'Read the passage "How Bees Navigate". The word "accurate" in the third paragraph is closest in meaning to ...',
    NULL,
    '[{"key":"A","text":"slow"},{"key":"B","text":"correct"},{"key":"C","text":"noisy"},{"key":"D","text":"difficult"},{"key":"E","text":"rare"}]',
    '{"key":"B"}',
    '["Cümlədə deyilir ki, rəqs vasitəsilə ötürülən məlumat təəccüblü dərəcədə \"accurate\"dir.", "Bu kontekstdə söz \"dəqiq, doğru\" mənasını verir.", "Düzgün qarşılıq: correct."]',
    '{"A":"\"slow\" sürəti bildirir, məlumatın dəqiqliyini deyil.","C":"\"noisy\" səsli deməkdir və kontekstə uyğun deyil.","D":"\"difficult\" çətinlik bildirir, mətn isə əksinə, sadə ünsiyyətin dəqiqliyini vurğulayır.","E":"\"rare\" nadir deməkdir, cümlədə tezlik mənası yoxdur."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_15',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_02',
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Read the passage "How Bees Navigate". Which of the following is NOT mentioned as a tool bees use?',
    NULL,
    '[{"key":"A","text":"the position of the sun"},{"key":"B","text":"landmarks around the hive"},{"key":"C","text":"the magnetic field of the Earth"},{"key":"D","text":"the sound of the wind"},{"key":"E","text":"a dance performed inside the hive"}]',
    '{"key":"D"}',
    '["İkinci abzas üç vasitəni sadalayır: günəşin mövqeyi, relyeflər və Yerin maqnit sahəsi.", "Üçüncü abzasda pətək daxilindəki rəqs də izah olunur.", "Küləyin səsi mətndə heç yadılmır, ona görə cavab D-dir."]',
    '{"A":"Bu, mətndə birinci vasitə kimi göstərilir.","B":"Relyeflər ikinci vasitə kimi verilir.","C":"Maqnit sahəsi üçüncü vasitə kimi qeyd olunur.","E":"Rəqs mətnin üçüncü abzasında ətraflı izah edilir."}',
    1.0,
    1,
    1
  ),
  (
    'q_p5_en_16',
    'english',
    'en_reading_comprehension',
    'passage_p5_en_02',
    11,
    'buraxilis',
    'mcq',
    3,
    0,
    NULL,
    'Read the passage "How Bees Navigate". It can be inferred from the last paragraph that ...',
    NULL,
    '[{"key":"A","text":"protecting bees is important for food production"},{"key":"B","text":"pesticides improve pollination in cities"},{"key":"C","text":"wild flowers are no longer necessary for bees"},{"key":"D","text":"bees will disappear completely by next year"},{"key":"E","text":"pollination is mainly caused by the wind"}]',
    '{"key":"A"}',
    '["Son abzasda deyilir ki, qidamızın təxminən üçdə biri tozlanmadan asılıdır.", "Arılar azaldığı üçün onların qorunması insan üçün də vacib olur.", "Düzgün nəticə A variantındadır."]',
    '{"B":"Mətn pesticidləri arılar üçün təhlükə kimi göstərir, fayda kimi deyil.","C":"Mətn vəhşi çiçəklərin itməsini problem adlandırır, yəni onlar zəruridir.","D":"Mətn azalma deyir, tam yox olma tarixi vermir.","E":"Tozlanmanın küləklə bağlı olması mətndə deyilmir."}',
    1.0,
    1,
    1
  );

-- -----------------------------------------------------------------------------
-- 5. KNOWLEDGE DOCUMENT + 2 CHUNKS (Tusi verified library, v3 English pack)
--    Chunks carry topic_id so retrieved context links to the curriculum topic.
--    Bilingual AZ + EN keywords inside every chunk for instant AZ matching.
-- -----------------------------------------------------------------------------
INSERT OR REPLACE INTO knowledge_documents (
  id, subject_id, title, file_name, mime_type, file_size, extracted_text, status,
  uploaded_by, verified_by, verified_at, created_at, updated_at
) VALUES (
  'kdoc_dim_en_v3',
  'english',
  'DİM Buraxılış: İngilis dili - Quantifiers, Subject-Verb Agreement və Reading Comprehension',
  'dim-english-quantifiers-agreement-reading.md',
  'text/markdown',
  2511,
  '# DİM Buraxılış: İngilis dili - Quantifiers, Subject-Verb Agreement və Reading Comprehension\n\n## 1. Quantifiers / miqdar sözləri (some, any, much, many, a few, a little)\n"some" təsdiq cümlələrində və nəzakətli təkliflərdə işlənir: "I have some questions", "Would you like some tea?"\n"any" inkar və sual cümlələrində işlənir: "I do not have any money", "Do you have any pens?"\n"many" sayılan isimlərlə (many students, many books), "much" sayılmayan isimlərlə (much water, much time) gəlir. "a few" sayılan isimlərlə (a few books), "a little" sayılmayan isimlərlə (a little time) işlənir.\n\n## 2. Subject-Verb Agreement / mübtəda və fel uzlaşması\n"everyone, everybody, someone, nobody, each, either, neither" tək sayılır: "Everyone is ready", "Each of the students has a dictionary", "Neither of the answers is correct".\n"news, physics, mathematics" tək feldən sonra gəlir: "The news was surprising".\n"police, people, cattle" cəm feldən sonra gəlir: "The police are investigating the case".\n"a number of" + cəm isim cəm fel tələb edir ("A number of students were absent"); "the number of" isə tək feldən sonra gəlir ("The number of students is growing").\n"either ... or" və "neither ... nor" quruluşunda fel ən yaxın mübtədaya uyğunlaşır: "Neither the teacher nor the students were late", "Neither the driver nor the passengers were injured". "both ... and" isə həmişə cəm fel tələb edir: "Both the teacher and the students think so".\n\n## 3. Reading Comprehension / oxuyub-anlama (DİM İngilis dili mətnləri)\nƏsas fikir (main idea): mətnin ilk və son abzasının ilk cümlələrinə bax, cavab bütün mətni ümumiləşdirən variantdır. Yalnız bir abzasın detalını verən variant əsas fikir deyil.\nDetal (detail, according to the passage): cavab mətndə birbaşa yazılır; rəqəm, ad, tarix və yer mətnlə hərfi müqayisə olunur.\nTrue / False sualları: yalnız mətnə əsaslan. Mətn susursa cavab False deyil, Not given ola bilər. "always, never, all, only" kimi kəskin sözlər olan variantlar çox vaxt yanlışdır.\nKontekstdə sinonim (synonym in context, closest in meaning): naməlum sözün ətrafındakı fellərə və sifətlərə bax, mənasını cümlə daxilində təxmin et: "Prices fell sharply" cümləsində "sharply" sürəti və böyük miqdarı bildirir.\nNəticə çıxarma (inference): mətndə deyilənlərdən məntiqi davam çıxar, mətnə yeni fakt əlavə etmə.',
  'verified',
  'user_admin_00001',
  'user_admin_00001',
  '2026-12-11T09:00:00Z',
  '2026-12-11T09:00:00Z',
  '2026-12-11T09:00:00Z'
);

INSERT OR REPLACE INTO knowledge_chunks (
  id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at
) VALUES
  (
    'kdoc_dim_en_v3_c1',
    'kdoc_dim_en_v3',
    'english',
    'en_quantifiers_agreement',
    0,
    '## Quantifiers və Subject-Verb Agreement / miqdar sözləri və mübtəda ilə felin uzlaşması\n"some" təsdiq cümləsində və nəzakətli təklifdə (I have some questions; Would you like some tea?), "any" inkar və sual cümləsində (I do not have any money; Do you have any pens?) işlənir.\n"many" sayılan isimlərlə (many students, many books), "much" sayılmayan isimlərlə (much water, much time) gəlir. "a few" sayılan isimlər üçün (a few books), "a little" sayılmayan isimlər üçün (a little time) işlənir.\nUzlaşma qaydaları: "everyone, everybody, someone, nobody, each, neither, either" tək feldən sonra gəlir (Everyone is ready; Each of the students has a dictionary; Neither of the answers is correct). "news, physics, mathematics" tək sayılır (The news was surprising), "police, people, cattle" isə cəm feldən sonra gəlir (The police are investigating).\n"a number of" + cəm isim cəm fel tələb edir (A number of students were absent), "the number of" tək feldən sonra gəlir (The number of students is growing). "either ... or" və "neither ... nor" quruluşunda fel ən yaxın mübtədaya uyğunlaşır (Neither the driver nor the passengers were injured), "both ... and" isə cəm fel tələb edir.\nAçar sözlər: Quantifiers, miqdar sözləri, miqdar, some, any, much, many, a few, a little, a lot of, Subject-Verb Agreement, mübtəda və fel uzlaşması, uzlaşma, kollektiv isimlər, everyone, each, neither nor, either or, a number of, the number of, sözönü.',
    'DİM Buraxılış: İngilis dili - 1. Quantifiers və Subject-Verb Agreement (miqdar və uzlaşma)',
    1,
    '2026-12-11T09:00:00Z'
  ),
  (
    'kdoc_dim_en_v3_c2',
    'kdoc_dim_en_v3',
    'english',
    'en_reading_comprehension',
    1,
    '## Reading Comprehension / oxuyub-anlama strategiyaları (DİM İngilis dili mətnləri)\nƏsas fikir (main idea): mətnin ilk və son abzasının ilk cümlələrinə bax; cavab bütün mətni ümumiləşdirən variantdır, yalnız bir abzasın detalını verən variant isə əsas fikir sayılmır.\nDetal (detail, according to the passage): cavab mətndə birbaşa yazılır; rəqəm, ad, tarix və yer mətnlə hərfi müqayisə olunur.\nTrue / False sualları: yalnız mətnə əsaslan; mətn susursa cavab False deyil, Not given ola bilər. "always, never, all, only" kimi kəskin sözləri olan variantlar çox vaxt yanlışdır. Variant mətndəki sözü saxlayıb mənasını dəyişirsə, bu tələdir.\nKontekstdə sinonim (synonym in context, closest in meaning): naməlum sözün ətrafındakı fellərə və sifətlərə bax, mənasını cümlə daxilində təxmin et (Prices fell sharply = qiymətlər kəskin düşdü; sharply = suddenly and by a large amount).\nNəticə çıxarma (inference): mətndə deyilənlərdən məntiqi davam çıxar, mətnə yeni fakt əlavə etmə və həddindən artıq ümumiləşdirmə etmə.\nAçar sözlər: Reading Comprehension, oxuyub-anlama, oxu, mətn, passage, mətnlə iş, main idea, əsas fikir, detail, detal, synonym in context, kontekstdə sinonim, closest in meaning, inference, nəticə çıxarma, true false, not given, reading sualları.',
    'DİM Buraxılış: İngilis dili - 2. Reading Comprehension (oxuyub-anlama)',
    1,
    '2026-12-11T09:00:00Z'
  );
