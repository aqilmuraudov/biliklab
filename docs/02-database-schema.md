# BilikLab — Verilənlər Bazası Sxemi (Cloudflare D1 / SQLite)

Tam SQL faylı: [02-database-schema.sql](02-database-schema.sql)

## 1. Entity-Relationship (ER) Diaqramı

```mermaid
erDiagram
    users ||--o{ user_sessions : has
    users ||--o{ subscriptions : subscribes
    users ||--o{ exam_attempts : takes
    users ||--o{ user_topic_mastery : tracks
    users ||--o{ daily_activity : logs
    users ||--o{ ai_interactions : asks
    users ||--o{ user_ai_daily_quota : limits
    users ||--o| parent_links : verified_by
    parent_links ||--o{ parent_notifications_log : sends_whatsapp
    parent_links ||--o{ parent_change_requests : audits

    subjects ||--o{ units : contains
    units ||--o{ topics : contains
    topics ||--o{ lesson_cards : has
    topics ||--o{ questions : has
    passages ||--o{ questions : groups

    exams ||--o{ exam_questions : includes
    questions ||--o{ exam_questions : placed_in
    exams ||--o{ exam_attempts : generates
    exam_attempts ||--o{ attempt_answers : records
    questions ||--o{ attempt_answers : answered_by
```

## 2. DİM Spesifik Dizayn Qərarları

1. **Bütün DİM Sual Tipləri Tək Cədvəldə (`questions`):**
   - `mcq`: 5 variantlı (A–E) qapalı test.
   - `open_numeric`: DİM açıq hesablama sualı (cavab + icazəli yuvarlaqlaşdırma `tolerance`).
   - `open_multi`: Bir neçə düzgün cavab seçimi (məs: `1, 3, 5`).
   - `matching`: 1–3 uyğunlaşdırma sualı (`{"pairs":{"1":"b","2":"d","3":"a"}}`).
   - `open_structured`: Mərhələli yazılı tipli sual (şagird addımları seçərək və ya özünü-yoxlama rubrikası ilə həll edir).
2. **Mətn və Dinləmə Sualları (`passages`):**
   - Azərbaycan dili və İngilis dilində bir mətnə və ya audioya 5–8 sual bağlana bilir (`questions.passage_id`). Audio fayl Cloudflare R2-də saxlanır (`audio_r2_key`) — trafik xərci **0$**.
3. **Sıfır-Xərcli Addım-Addım İzahlar:**
   - Hər sualın `solution_steps_json` və `distractor_notes_json` sahələri var. Şagird səhv edəndə dərhal bu hazır izah göstərilir; yalnız əlavə sualı olarsa canlı AI çağırılır.
4. **D1 Performans Optimizasiyası:**
   - Valideyn hesabatı və Ana Ekran qrafikləri üçün milyonlarla `attempt_answers` sətirini hər dəfə saymaq yerinə `daily_activity` və `user_topic_mastery` cədvəlləri **pre-aggregated** (əvvəlcədən cəmlənmiş) saxlanır → 1 oxuma ilə bütün həftəlik statistika açılır.
5. **5 AZN Abunəlik + AI Limit Qoruması:**
   - `subscriptions.price_qepik = 500` (5.00 AZN).
   - `user_ai_daily_quota` hər şagirdin gündəlik canlı AI sorğu sayını (Free: 2/gün, Pro: 15/gün) sürətli şəkildə nəzarətdə saxlayır.
6. **Unikal UID + Müdaxiləsiz Valideyn Kilidi (`parent_links`):**
   - Hər şagirdin `users.student_uid` (`BL-48291` kimi) unikal kodu var.
   - Valideyn WhatsApp-la təsdiqlədikdən sonra `parent_links.is_locked = 1` olur — API səviyyəsində şagird tokeni ilə bu sətirdə `UPDATE` və ya `DELETE` bloklanır.
   - Bütün avtomatik WhatsApp hesabatları `parent_notifications_log`, dəyişiklik cəhdləri isə `parent_change_requests` cədvəlində qeydə alınır.

## 3. Faza 1 (MVP) Üçün Başlanğıc Seed Fənləri
- `az_lang` — Azərbaycan dili (`buraxilis`, bütün qruplar)
- `math` — Riyaziyyat (`both`, bütün qruplar)
- `english` — İngilis dili (`buraxilis`, bütün qruplar)

Faza 2-də sadəcə `subjects` cədvəlində `physics`, `chemistry`, `informatics`, `biology`, `history`, `geography`, `literature` sətirlərini `is_active = 1` etməklə bütün I–V qruplar sistemə daxil olur — sxemdə heç bir dəyişikliyə ehtiyac qalmır.
