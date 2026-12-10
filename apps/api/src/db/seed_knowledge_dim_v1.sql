-- Official DIM Buraxilis Verified Knowledge Packs (v1)
INSERT OR REPLACE INTO knowledge_documents (id, subject_id, title, file_name, mime_type, file_size, extracted_text, status, uploaded_by, verified_by, verified_at, created_at, updated_at) VALUES ('kdoc_dim_math_v1', 'math', 'DİM Buraxılış: Riyaziyyat — Rəsmi Qaydalar və Düsturlar', 'dim-math-buraxilis-qaydalar.md', 'text/markdown', 3687, '# DİM Buraxılış: Riyaziyyat — Rəsmi Qaydalar və Düsturlar

## 1. Adi və onluq kəsrlər, faiz və tənasüb
Adi kəsr a/b şəklində yazılır (b ≠ 0). Kəsrləri toplamaq və çıxmaq üçün ortaq məxrəcə gətirmək lazımdır. Kəsri kəsrə bölmək üçün birinci kəsri ikincinin tərsinə vurmaq lazımdır: (a/b) : (c/d) = (a/b) · (d/c).
Ədədin p%-ni tapmaq üçün ədədi p-yə vurub 100-ə bölmək lazımdır: A · (p / 100). p%-i B olan ədədi tapmaq üçün B · 100 / p düsturundan istifadə olunur.
Tənasüb a : b = c : d bərabərliyidir. Tənasübün əsas xassəsi: kənar hədlərin hasili orta hədlərin hasilinə bərabərdir (a · d = b · c). DİM məsələlərində ardıcıl faiz artımı/azalması zamanı hər dəyişiklik son qiymətə tətbiq olunur: A · (1 ± p₁/100) · (1 ± p₂/100).

## 2. Qüvvət, kvadrat kök və müxtəsər vurma düsturları
Qüvvətin əsas xassələri (a > 0): aᵐ · aⁿ = aᵐ⁺ⁿ, aᵐ : aⁿ = aᵐ⁻ⁿ, (aᵐ)ⁿ = aᵐ·ⁿ, (a·b)ⁿ = aⁿ·bⁿ, a⁰ = 1 (a ≠ 0), a⁻ⁿ = 1 / aⁿ.
Hesabi kvadrat kök: √a ≥ 0 və (√a)² = a (a ≥ 0). DİM-də ən çox düşən tələ: √(a²) = |a|. Əgər a < 0 olarsa, √(a²) = -a olur. Hasilin kökü: √(a·b) = √a · √b (a ≥ 0, b ≥ 0).
Müxtəsər vurma düsturları:
- (a + b)² = a² + 2ab + b²
- (a - b)² = a² - 2ab + b²
- a² - b² = (a - b)(a + b)
- (a + b)³ = a³ + 3a²b + 3ab² + b³
- (a - b)³ = a³ - 3a²b + 3ab² - b³
- a³ + b³ = (a + b)(a² - ab + b²)
- a³ - b³ = (a - b)(a² + ab + b²)

## 3. Xətti və kvadrat tənliklər, Viyet teoremi
Kvadrat tənlik: ax² + bx + c = 0 (a ≠ 0). Diskriminant: D = b² - 4ac.
- D > 0 olduqda iki müxtəlif həqiqi kökü var: x₁,₂ = (-b ± √D) / (2a).
- D = 0 olduqda iki bərabər kökü var: x = -b / (2a).
- D < 0 olduqda həqiqi kökü yoxdur.
Viyet teoremi (D ≥ 0 olduqda):
- x₁ + x₂ = -b / a
- x₁ · x₂ = c / a
Çevrilmiş kvadrat tənlikdə (x² + px + q = 0): x₁ + x₂ = -p və x₁ · x₂ = q.
DİM-də tez-tez soruşulan ifadələr: x₁² + x₂² = (x₁ + x₂)² - 2x₁x₂; 1/x₁ + 1/x₂ = (x₁ + x₂) / (x₁x₂).

## 4. Xətti və kvadrat bərabərsizliklər
Bərabərsizliyin hər iki tərəfini müsbət ədədə vurduqda və ya böldükdə bərabərsizlik işarəsi dəyişmir.
DİM-də əsas diqqət edilməli qayda: bərabərsizliyin hər iki tərəfini MƏNFİ ədədə vurduqda və ya böldükdə bərabərsizlik işarəsi əksinə çevrilir (> işarəsi < olur, ≥ işarəsi ≤ olur).
Kvadrat bərabərsizlikləri (ax² + bx + c > 0) həll etmək üçün əvvəl ax² + bx + c = 0 tənliyinin kökləri tapılır, ədəd oxunda qeyd olunur və intervallar üsulu (və ya parabolanın qollarının istiqaməti) ilə işarələr müəyyən edilir. a > 0 və D < 0 olduqda ax² + bx + c ifadəsi bütün həqiqi x-lər üçün həmişə müsbətdir.

## 5. Üçbucaqlar və Pifaqor teoremi
Üçbucağın daxili bucaqlarının cəmi 180°-dir. Xarici bucaq özünə qonşu olmayan iki daxili bucağın cəminə bərabərdir.
Üçbucaq bərabərsizliyi: üçbucağın istənilən tərəfi digər iki tərəfin cəmindən kiçik, fərqinin modulundan böyükdür: |a - b| < c < a + b.
Düzbucaqlı üçbucaqda Pifaqor teoremi: katetlərin kvadratları cəmi hipotenuzun kvadratına bərabərdir: a² + b² = c².
Ən çox düşən Pifaqor üçlükləri: (3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25).
30°-li bucaq qarşısındakı katet hipotenuzun yarısına bərabərdir. Düzbucaqlı üçbucağın sahəsi S = (a · b) / 2, ixtiyari üçbucağın sahəsi S = (a · hₐ) / 2 düsturu ilə hesablanır.', 'verified', 'user_admin_00001', 'user_admin_00001', '2026-12-10T09:09:20Z', '2026-12-10T09:09:20Z', '2026-12-10T09:09:20Z');
DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_math_v1';
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_math_v1_c1', 'kdoc_dim_math_v1', 'math', NULL, 0, '## 1. Adi və onluq kəsrlər, faiz və tənasüb
Adi kəsr a/b şəklində yazılır (b ≠ 0). Kəsrləri toplamaq və çıxmaq üçün ortaq məxrəcə gətirmək lazımdır. Kəsri kəsrə bölmək üçün birinci kəsri ikincinin tərsinə vurmaq lazımdır: (a/b) : (c/d) = (a/b) · (d/c).
Ədədin p%-ni tapmaq üçün ədədi p-yə vurub 100-ə bölmək lazımdır: A · (p / 100). p%-i B olan ədədi tapmaq üçün B · 100 / p düsturundan istifadə olunur.
Tənasüb a : b = c : d bərabərliyidir. Tənasübün əsas xassəsi: kənar hədlərin hasili orta hədlərin hasilinə bərabərdir (a · d = b · c). DİM məsələlərində ardıcıl faiz artımı/azalması zamanı hər dəyişiklik son qiymətə tətbiq olunur: A · (1 ± p₁/100) · (1 ± p₂/100).', 'DİM Buraxılış: Riyaziyyat — 1. Adi və onluq kəsrlər, faiz və tənasüb', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_math_v1_c2', 'kdoc_dim_math_v1', 'math', NULL, 1, '## 2. Qüvvət, kvadrat kök və müxtəsər vurma düsturları
Qüvvətin əsas xassələri (a > 0): aᵐ · aⁿ = aᵐ⁺ⁿ, aᵐ : aⁿ = aᵐ⁻ⁿ, (aᵐ)ⁿ = aᵐ·ⁿ, (a·b)ⁿ = aⁿ·bⁿ, a⁰ = 1 (a ≠ 0), a⁻ⁿ = 1 / aⁿ.
Hesabi kvadrat kök: √a ≥ 0 və (√a)² = a (a ≥ 0). DİM-də ən çox düşən tələ: √(a²) = |a|. Əgər a < 0 olarsa, √(a²) = -a olur. Hasilin kökü: √(a·b) = √a · √b (a ≥ 0, b ≥ 0).
Müxtəsər vurma düsturları:
- (a + b)² = a² + 2ab + b²
- (a - b)² = a² - 2ab + b²
- a² - b² = (a - b)(a + b)
- (a + b)³ = a³ + 3a²b + 3ab² + b³
- (a - b)³ = a³ - 3a²b + 3ab² - b³
- a³ + b³ = (a + b)(a² - ab + b²)
- a³ - b³ = (a - b)(a² + ab + b²)', 'DİM Buraxılış: Riyaziyyat — 2. Qüvvət, kvadrat kök və müxtəsər vurma düsturları', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_math_v1_c3', 'kdoc_dim_math_v1', 'math', NULL, 2, '## 3. Xətti və kvadrat tənliklər, Viyet teoremi
Kvadrat tənlik: ax² + bx + c = 0 (a ≠ 0). Diskriminant: D = b² - 4ac.
- D > 0 olduqda iki müxtəlif həqiqi kökü var: x₁,₂ = (-b ± √D) / (2a).
- D = 0 olduqda iki bərabər kökü var: x = -b / (2a).
- D < 0 olduqda həqiqi kökü yoxdur.
Viyet teoremi (D ≥ 0 olduqda):
- x₁ + x₂ = -b / a
- x₁ · x₂ = c / a
Çevrilmiş kvadrat tənlikdə (x² + px + q = 0): x₁ + x₂ = -p və x₁ · x₂ = q.
DİM-də tez-tez soruşulan ifadələr: x₁² + x₂² = (x₁ + x₂)² - 2x₁x₂; 1/x₁ + 1/x₂ = (x₁ + x₂) / (x₁x₂).', 'DİM Buraxılış: Riyaziyyat — 3. Xətti və kvadrat tənliklər, Viyet teoremi', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_math_v1_c4', 'kdoc_dim_math_v1', 'math', NULL, 3, '## 4. Xətti və kvadrat bərabərsizliklər
Bərabərsizliyin hər iki tərəfini müsbət ədədə vurduqda və ya böldükdə bərabərsizlik işarəsi dəyişmir.
DİM-də əsas diqqət edilməli qayda: bərabərsizliyin hər iki tərəfini MƏNFİ ədədə vurduqda və ya böldükdə bərabərsizlik işarəsi əksinə çevrilir (> işarəsi < olur, ≥ işarəsi ≤ olur).
Kvadrat bərabərsizlikləri (ax² + bx + c > 0) həll etmək üçün əvvəl ax² + bx + c = 0 tənliyinin kökləri tapılır, ədəd oxunda qeyd olunur və intervallar üsulu (və ya parabolanın qollarının istiqaməti) ilə işarələr müəyyən edilir. a > 0 və D < 0 olduqda ax² + bx + c ifadəsi bütün həqiqi x-lər üçün həmişə müsbətdir.', 'DİM Buraxılış: Riyaziyyat — 4. Xətti və kvadrat bərabərsizliklər', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_math_v1_c5', 'kdoc_dim_math_v1', 'math', NULL, 4, '## 5. Üçbucaqlar və Pifaqor teoremi
Üçbucağın daxili bucaqlarının cəmi 180°-dir. Xarici bucaq özünə qonşu olmayan iki daxili bucağın cəminə bərabərdir.
Üçbucaq bərabərsizliyi: üçbucağın istənilən tərəfi digər iki tərəfin cəmindən kiçik, fərqinin modulundan böyükdür: |a - b| < c < a + b.
Düzbucaqlı üçbucaqda Pifaqor teoremi: katetlərin kvadratları cəmi hipotenuzun kvadratına bərabərdir: a² + b² = c².
Ən çox düşən Pifaqor üçlükləri: (3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25).
30°-li bucaq qarşısındakı katet hipotenuzun yarısına bərabərdir. Düzbucaqlı üçbucağın sahəsi S = (a · b) / 2, ixtiyari üçbucağın sahəsi S = (a · hₐ) / 2 düsturu ilə hesablanır.', 'DİM Buraxılış: Riyaziyyat — 5. Üçbucaqlar və Pifaqor teoremi', 1, '2026-12-10T09:09:20Z');
INSERT OR REPLACE INTO knowledge_documents (id, subject_id, title, file_name, mime_type, file_size, extracted_text, status, uploaded_by, verified_by, verified_at, created_at, updated_at) VALUES ('kdoc_dim_az_v1', 'az_lang', 'DİM Buraxılış: Azərbaycan dili — Rəsmi Qrammatika Qaydaları', 'dim-az-lang-buraxilis-qaydalar.md', 'text/markdown', 4186, '# DİM Buraxılış: Azərbaycan dili — Rəsmi Qrammatika Qaydaları

## 1. Fonetika: Saitlər, samitlər və ahəng qanunu
Azərbaycan dilində 9 sait (a, ı, o, u, e, ə, i, ö, ü) və 25 samit səs (23 hərf; k hərfi [k], [k''] və [g''] səslərini, q hərfi bəzən [k''] səsini verə bilər) var.
Saitlərin təsnifatı:
- Qalın saitlər: a, ı, o, u. İncə saitlər: e, ə, i, ö, ü.
- Açıq saitlər: a, e, ə, o, ö. Qapalı saitlər: ı, i, u, ü.
- Dodaqlanan saitlər: o, ö, u, ü. Dodaqlanmayan saitlər: a, e, ə, ı, i.
Samitlər kar və cingiltili olur. 4 sonor (kar qarşılığı olmayan cingiltili) samit var: l, m, n, r. Cingiltili qarşılığı olmayan kar samit: h.
Ahəng qanunu sözdə qalın və ya incə saitlərin bir-birini izləməsidir (məsələn, "kitab" sözündə i incə, a qalın olduğu üçün ahəng qanunu pozulub). DİM imtahanında sözün fonetik təhlili həmişə TƏLƏFFÜZ (deyiliş) əsasında aparılır, yalnız heca, vurğu və ahəng qanunu yazılış əsasında müəyyən olunur.

## 2. Morfologiya: İsmin halları və mənsubiyyət şəkilçisi
İsmin 6 halı var:
1. Adlıq hal (şəkilçisiz): kim? nə? hara?
2. Yiyəlik hal (-ın⁴, -nın⁴): kimin? nəyin? haranın? (müəyyən və qeyri-müəyyən yiyəlik hal).
3. Yönlük hal (-a², -ya²): kimə? nəyə? haraya?
4. Təsirlik hal (-ı⁴, -nı⁴): kimi? nəyi? haranı? (müəyyən və qeyri-müəyyən təsirlik hal).
5. Yerlik hal (-da²): kimdə? nədə? harada?
6. Çıxışlıq hal (-dan²): kimdən? nədən? haradan?
DİM-də tez-tez düşən fərq: III şəxs təkin mənsubiyyət şəkilçisi (-ı⁴) ilə təsirlik hal şəkilçisini (-ı⁴) fərqləndirmək üçün sözün əvvəlinə "onun" artırmaq lazımdır. "Onun kitabı maraqlıdır" cümləsində "-ı" mənsubiyyətdir; "Kitabı oxudum" cümləsində "-ı" təsirlik haldır (nəyi? sualına cavab verir və "onun" artırmaq olmur).

## 3. Nitq hissələri: Əsas və köməkçi nitq hissələri
Əsas nitq hissələri (6 dənə): isim, sifət, say, əvəzlik, feil, zərf. Bunların müstəqil leksik mənası var, suala cavab verir və cümlə üzvü olur.
Köməkçi nitq hissələri (5 dənə): qoşma, bağlayıcı, ədat, modal sözlər, nida. Bunların müstəqil leksik mənası yoxdur, suala cavab vermir və ayrılıqda cümlə üzvü olmur (qoşma qoşulduğu sözlə birlikdə cümlə üzvü olur).
Feilin təsriflənməyən formaları: məsdər (-maq²), feili sifət (-an², -mış⁴, -acaq², -ası² və s.), feili bağlama (-ıb⁴, -araq², -anda², -dıqca⁴ və s.). Feili bağlama heç vaxt hal və cəm şəkilçisi qəbul etmir və cümlədə yalnız zərflik olur.

## 4. Sintaksis: Söz birləşmələri və cümlə üzvləri
Söz birləşmələri əsas tərəfinin (ikinci tərəfin) ifadə vasitəsinə görə iki yerə bölünür: ismi birləşmələr və feili birləşmələr (əsas tərəfi məsdər, feili sifət və ya feili bağlama ilə ifadə olunur).
Cümlənin baş üzvləri: mübtəda (kim? nə? hara?) və xəbər (feili xəbər və ismi xəbər).
İkinci dərəcəli üzvlər: tamamlıq (vasitəli və vasitəsiz), təyin (necə? nə cür? hansı? neçə?), zərflik (tərzi-hərəkət, zaman, yer, kəmiyyət, səbəb, məqsəd).
DİM-də vacib qayda: xitab və ara sözlər cümlə üzvü sayılmır və cümlədə digər sözlərdən vergüllə ayrılır (ortada gələrsə hər iki tərəfdən vergül qoyulur).

## 5. Mürəkkəb cümlə və durğu işarələri
Mürəkkəb cümlələr iki yerə bölünür: tabesiz mürəkkəb cümlə (bərabərhüquqlu sadə cümlələrdən ibarətdir; "və, amma, ancaq, lakin, ya, gah, həm" kimi bağlayıcılarla və ya intonasiya ilə bağlanır) və tabeli mürəkkəb cümlə (baş cümlə və budaq cümlədən ibarətdir; "ki, çünki, əgər, hərçənd, nə qədər ki" kimi tabelilik bağlayıcıları, bağlayıcı sözlər və ya "-sa²" şəkilçisi ilə bağlanır).
Durğu işarələri qaydası: "ki" bağlayıcısından SONRA vergül qoyulur ("Bilirəm ki, imtahanda uğur qazanacaqsan"). "Amma, ancaq, lakin, çünki, ona görə ki" bağlayıcılarından ƏVVƏL vergül qoyulur.', 'verified', 'user_admin_00001', 'user_admin_00001', '2026-12-10T09:09:20Z', '2026-12-10T09:09:20Z', '2026-12-10T09:09:20Z');
DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_az_v1';
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_az_v1_c1', 'kdoc_dim_az_v1', 'az_lang', NULL, 0, '## 1. Fonetika: Saitlər, samitlər və ahəng qanunu
Azərbaycan dilində 9 sait (a, ı, o, u, e, ə, i, ö, ü) və 25 samit səs (23 hərf; k hərfi [k], [k''] və [g''] səslərini, q hərfi bəzən [k''] səsini verə bilər) var.
Saitlərin təsnifatı:
- Qalın saitlər: a, ı, o, u. İncə saitlər: e, ə, i, ö, ü.
- Açıq saitlər: a, e, ə, o, ö. Qapalı saitlər: ı, i, u, ü.
- Dodaqlanan saitlər: o, ö, u, ü. Dodaqlanmayan saitlər: a, e, ə, ı, i.
Samitlər kar və cingiltili olur. 4 sonor (kar qarşılığı olmayan cingiltili) samit var: l, m, n, r. Cingiltili qarşılığı olmayan kar samit: h.
Ahəng qanunu sözdə qalın və ya incə saitlərin bir-birini izləməsidir (məsələn, "kitab" sözündə i incə, a qalın olduğu üçün ahəng qanunu pozulub). DİM imtahanında sözün fonetik təhlili həmişə TƏLƏFFÜZ (deyiliş) əsasında aparılır, yalnız heca, vurğu və ahəng qanunu yazılış əsasında müəyyən olunur.', 'DİM Buraxılış: Azərbaycan dili — 1. Fonetika: Saitlər, samitlər və ahəng qanunu', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_az_v1_c2', 'kdoc_dim_az_v1', 'az_lang', NULL, 1, '## 2. Morfologiya: İsmin halları və mənsubiyyət şəkilçisi
İsmin 6 halı var:
1. Adlıq hal (şəkilçisiz): kim? nə? hara?
2. Yiyəlik hal (-ın⁴, -nın⁴): kimin? nəyin? haranın? (müəyyən və qeyri-müəyyən yiyəlik hal).
3. Yönlük hal (-a², -ya²): kimə? nəyə? haraya?
4. Təsirlik hal (-ı⁴, -nı⁴): kimi? nəyi? haranı? (müəyyən və qeyri-müəyyən təsirlik hal).
5. Yerlik hal (-da²): kimdə? nədə? harada?
6. Çıxışlıq hal (-dan²): kimdən? nədən? haradan?
DİM-də tez-tez düşən fərq: III şəxs təkin mənsubiyyət şəkilçisi (-ı⁴) ilə təsirlik hal şəkilçisini (-ı⁴) fərqləndirmək üçün sözün əvvəlinə "onun" artırmaq lazımdır. "Onun kitabı maraqlıdır" cümləsində "-ı" mənsubiyyətdir; "Kitabı oxudum" cümləsində "-ı" təsirlik haldır (nəyi? sualına cavab verir və "onun" artırmaq olmur).', 'DİM Buraxılış: Azərbaycan dili — 2. Morfologiya: İsmin halları və mənsubiyyət şəkilçisi', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_az_v1_c3', 'kdoc_dim_az_v1', 'az_lang', NULL, 2, '## 3. Nitq hissələri: Əsas və köməkçi nitq hissələri
Əsas nitq hissələri (6 dənə): isim, sifət, say, əvəzlik, feil, zərf. Bunların müstəqil leksik mənası var, suala cavab verir və cümlə üzvü olur.
Köməkçi nitq hissələri (5 dənə): qoşma, bağlayıcı, ədat, modal sözlər, nida. Bunların müstəqil leksik mənası yoxdur, suala cavab vermir və ayrılıqda cümlə üzvü olmur (qoşma qoşulduğu sözlə birlikdə cümlə üzvü olur).
Feilin təsriflənməyən formaları: məsdər (-maq²), feili sifət (-an², -mış⁴, -acaq², -ası² və s.), feili bağlama (-ıb⁴, -araq², -anda², -dıqca⁴ və s.). Feili bağlama heç vaxt hal və cəm şəkilçisi qəbul etmir və cümlədə yalnız zərflik olur.', 'DİM Buraxılış: Azərbaycan dili — 3. Nitq hissələri: Əsas və köməkçi nitq hissələri', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_az_v1_c4', 'kdoc_dim_az_v1', 'az_lang', NULL, 3, '## 4. Sintaksis: Söz birləşmələri və cümlə üzvləri
Söz birləşmələri əsas tərəfinin (ikinci tərəfin) ifadə vasitəsinə görə iki yerə bölünür: ismi birləşmələr və feili birləşmələr (əsas tərəfi məsdər, feili sifət və ya feili bağlama ilə ifadə olunur).
Cümlənin baş üzvləri: mübtəda (kim? nə? hara?) və xəbər (feili xəbər və ismi xəbər).
İkinci dərəcəli üzvlər: tamamlıq (vasitəli və vasitəsiz), təyin (necə? nə cür? hansı? neçə?), zərflik (tərzi-hərəkət, zaman, yer, kəmiyyət, səbəb, məqsəd).
DİM-də vacib qayda: xitab və ara sözlər cümlə üzvü sayılmır və cümlədə digər sözlərdən vergüllə ayrılır (ortada gələrsə hər iki tərəfdən vergül qoyulur).', 'DİM Buraxılış: Azərbaycan dili — 4. Sintaksis: Söz birləşmələri və cümlə üzvləri', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_az_v1_c5', 'kdoc_dim_az_v1', 'az_lang', NULL, 4, '## 5. Mürəkkəb cümlə və durğu işarələri
Mürəkkəb cümlələr iki yerə bölünür: tabesiz mürəkkəb cümlə (bərabərhüquqlu sadə cümlələrdən ibarətdir; "və, amma, ancaq, lakin, ya, gah, həm" kimi bağlayıcılarla və ya intonasiya ilə bağlanır) və tabeli mürəkkəb cümlə (baş cümlə və budaq cümlədən ibarətdir; "ki, çünki, əgər, hərçənd, nə qədər ki" kimi tabelilik bağlayıcıları, bağlayıcı sözlər və ya "-sa²" şəkilçisi ilə bağlanır).
Durğu işarələri qaydası: "ki" bağlayıcısından SONRA vergül qoyulur ("Bilirəm ki, imtahanda uğur qazanacaqsan"). "Amma, ancaq, lakin, çünki, ona görə ki" bağlayıcılarından ƏVVƏL vergül qoyulur.', 'DİM Buraxılış: Azərbaycan dili — 5. Mürəkkəb cümlə və durğu işarələri', 1, '2026-12-10T09:09:20Z');
INSERT OR REPLACE INTO knowledge_documents (id, subject_id, title, file_name, mime_type, file_size, extracted_text, status, uploaded_by, verified_by, verified_at, created_at, updated_at) VALUES ('kdoc_dim_en_v1', 'english', 'DİM Buraxılış: İngilis dili — Rəsmi Qrammatika və İmtahan Qaydaları', 'dim-english-buraxilis-qaydalar.md', 'text/markdown', 4154, '# DİM Buraxılış: İngilis dili — Rəsmi Qrammatika və İmtahan Qaydaları

## 1. Articles (a, an, the, zero article) and Nouns
Indefinite articles "a" (before consonant sounds: a university, a European city) and "an" (before vowel sounds: an hour, an honest man) are used ONLY with singular countable nouns.
Definite article "the" is used with unique objects (the Sun, the Earth), superlatives (the best), ordinal numbers (the first), rivers, seas, oceans, mountain ranges (the Alps, the Caspian Sea), and countries with plural/republic/kingdom names (the USA, the UK, the Netherlands).
Zero article is used before uncountable nouns in general (advice, information, news, furniture, luggage, knowledge, weather, progress), meals, languages, and single mountains/lakes (Mount Everest, Lake Goygol).
DİM trap: "news, physics, mathematics, economics, politics" end in -s but are SINGULAR uncountable nouns and take a singular verb ("The news is good"). "Police, people, cattle, goods, clothes" always take a PLURAL verb.

## 2. Quantifiers and Subject-Verb Agreement
Countable plural nouns use: many, few, a few, several, a number of.
Uncountable nouns use: much, little, a little, a great deal of.
Both countable and uncountable use: some, any, a lot of, lots of, plenty of, enough.
Classic DİM Subject-Verb Agreement rules:
- "A number of + plural noun" takes a PLURAL verb ("A number of students ARE waiting").
- "The number of + plural noun" takes a SINGULAR verb ("The number of students IS increasing").
- With "neither ... nor" and "either ... or", the verb agrees with the CLOSER subject ("Neither the teacher nor the students WERE late").
- "Each / Every / Everyone / Somebody / Nobody" always take a SINGULAR verb ("Every student has a book").

## 3. Verb Tenses and Passive Voice
Present Perfect (have/has + V3) is used for actions connected to the present or with unspecified past time; signal words: already, yet, just, ever, never, recently, since (+ point in time: since 2020), for (+ period of time: for 3 years).
Past Simple (V2 / did) is used with definite finished past time: yesterday, last week, two days ago, in 2015, when I was a child. DİM rule: NEVER use Present Perfect with "yesterday", "ago", or "last year".
Passive Voice formula: be (in the required tense) + V3 (past participle).
- Present Simple Passive: am/is/are + V3 ("The letters are sent every day").
- Past Simple Passive: was/were + V3 ("The bridge was built in 1998").
- Present Perfect Passive: have/has been + V3 ("The work has been finished").
- Modal Passive: modal + be + V3 ("The rule must be followed").

## 4. Modal Verbs and Conditionals
Key modal verb rules for DİM:
- "must" / "have to" express obligation; "mustn''t" expresses prohibition, while "don''t have to / needn''t" expresses lack of necessity.
- "can / could / be able to" express ability; after modals (except "ought to" and "have to") always use bare infinitive WITHOUT "to" ("She must study", NOT "She must to study").
Conditionals:
- Zero Conditional (general truths): If + Present Simple, Present Simple.
- First Conditional (real future possibility): If + Present Simple, will + V1 ("If it rains, we will stay at home"). DİM trap: NEVER put "will" inside the "if" or "when/as soon as/until" clause!
- Second Conditional (unreal present/future): If + Past Simple, would + V1 ("If I were you, I would prepare daily").

## 5. Reported Speech and Sequence of Tenses
When the reporting verb is in the past (said, told, asked), tenses shift one step back (backshift):
- Present Simple -> Past Simple; Present Continuous -> Past Continuous; Past Simple -> Past Perfect (had + V3); Present Perfect -> Past Perfect; will -> would; can -> could.
DİM rules for Reported Questions:
- Reported questions ALWAYS use DIRECT (statement) word order (Subject + Verb), NOT question word order, and end with a period ("He asked where I lived", NOT "He asked where did I live").
- For Yes/No questions, use "if" or "whether" ("She asked if I had finished the test").
- "tell" requires an object ("He told me that..."); "say" does NOT take a direct person object without "to" ("He said to me that...").', 'verified', 'user_admin_00001', 'user_admin_00001', '2026-12-10T09:09:20Z', '2026-12-10T09:09:20Z', '2026-12-10T09:09:20Z');
DELETE FROM knowledge_chunks WHERE document_id = 'kdoc_dim_en_v1';
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_en_v1_c1', 'kdoc_dim_en_v1', 'english', NULL, 0, '## 1. Articles (a, an, the, zero article) and Nouns
Indefinite articles "a" (before consonant sounds: a university, a European city) and "an" (before vowel sounds: an hour, an honest man) are used ONLY with singular countable nouns.
Definite article "the" is used with unique objects (the Sun, the Earth), superlatives (the best), ordinal numbers (the first), rivers, seas, oceans, mountain ranges (the Alps, the Caspian Sea), and countries with plural/republic/kingdom names (the USA, the UK, the Netherlands).
Zero article is used before uncountable nouns in general (advice, information, news, furniture, luggage, knowledge, weather, progress), meals, languages, and single mountains/lakes (Mount Everest, Lake Goygol).
DİM trap: "news, physics, mathematics, economics, politics" end in -s but are SINGULAR uncountable nouns and take a singular verb ("The news is good"). "Police, people, cattle, goods, clothes" always take a PLURAL verb.', 'DİM Buraxılış: İngilis dili — 1. Articles (a, an, the, zero article) and Nouns', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_en_v1_c2', 'kdoc_dim_en_v1', 'english', NULL, 1, '## 2. Quantifiers and Subject-Verb Agreement
Countable plural nouns use: many, few, a few, several, a number of.
Uncountable nouns use: much, little, a little, a great deal of.
Both countable and uncountable use: some, any, a lot of, lots of, plenty of, enough.
Classic DİM Subject-Verb Agreement rules:
- "A number of + plural noun" takes a PLURAL verb ("A number of students ARE waiting").
- "The number of + plural noun" takes a SINGULAR verb ("The number of students IS increasing").
- With "neither ... nor" and "either ... or", the verb agrees with the CLOSER subject ("Neither the teacher nor the students WERE late").
- "Each / Every / Everyone / Somebody / Nobody" always take a SINGULAR verb ("Every student has a book").', 'DİM Buraxılış: İngilis dili — 2. Quantifiers and Subject-Verb Agreement', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_en_v1_c3', 'kdoc_dim_en_v1', 'english', NULL, 2, '## 3. Verb Tenses and Passive Voice
Present Perfect (have/has + V3) is used for actions connected to the present or with unspecified past time; signal words: already, yet, just, ever, never, recently, since (+ point in time: since 2020), for (+ period of time: for 3 years).
Past Simple (V2 / did) is used with definite finished past time: yesterday, last week, two days ago, in 2015, when I was a child. DİM rule: NEVER use Present Perfect with "yesterday", "ago", or "last year".
Passive Voice formula: be (in the required tense) + V3 (past participle).
- Present Simple Passive: am/is/are + V3 ("The letters are sent every day").
- Past Simple Passive: was/were + V3 ("The bridge was built in 1998").
- Present Perfect Passive: have/has been + V3 ("The work has been finished").
- Modal Passive: modal + be + V3 ("The rule must be followed").', 'DİM Buraxılış: İngilis dili — 3. Verb Tenses and Passive Voice', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_en_v1_c4', 'kdoc_dim_en_v1', 'english', NULL, 3, '## 4. Modal Verbs and Conditionals
Key modal verb rules for DİM:
- "must" / "have to" express obligation; "mustn''t" expresses prohibition, while "don''t have to / needn''t" expresses lack of necessity.
- "can / could / be able to" express ability; after modals (except "ought to" and "have to") always use bare infinitive WITHOUT "to" ("She must study", NOT "She must to study").
Conditionals:
- Zero Conditional (general truths): If + Present Simple, Present Simple.
- First Conditional (real future possibility): If + Present Simple, will + V1 ("If it rains, we will stay at home"). DİM trap: NEVER put "will" inside the "if" or "when/as soon as/until" clause!
- Second Conditional (unreal present/future): If + Past Simple, would + V1 ("If I were you, I would prepare daily").', 'DİM Buraxılış: İngilis dili — 4. Modal Verbs and Conditionals', 1, '2026-12-10T09:09:20Z');
INSERT INTO knowledge_chunks (id, document_id, subject_id, topic_id, chunk_index, content, source_ref, is_verified, created_at) VALUES ('kdoc_dim_en_v1_c5', 'kdoc_dim_en_v1', 'english', NULL, 4, '## 5. Reported Speech and Sequence of Tenses
When the reporting verb is in the past (said, told, asked), tenses shift one step back (backshift):
- Present Simple -> Past Simple; Present Continuous -> Past Continuous; Past Simple -> Past Perfect (had + V3); Present Perfect -> Past Perfect; will -> would; can -> could.
DİM rules for Reported Questions:
- Reported questions ALWAYS use DIRECT (statement) word order (Subject + Verb), NOT question word order, and end with a period ("He asked where I lived", NOT "He asked where did I live").
- For Yes/No questions, use "if" or "whether" ("She asked if I had finished the test").
- "tell" requires an object ("He told me that..."); "say" does NOT take a direct person object without "to" ("He said to me that...").', 'DİM Buraxılış: İngilis dili — 5. Reported Speech and Sequence of Tenses', 1, '2026-12-10T09:09:20Z');
