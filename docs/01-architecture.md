# BilikLab — Sistem Arxitekturası (Faza 1 MVP → Faza 3 Miqyaslanma)

## 1. Cloudflare ($5/ay Workers Paid) Yetərlidirmi? — Dürüst Texniki Qiymətləndirmə

**Qısa cavab:** Bəli — **ilk 30,000–50,000 aktiv şagirdə qədər** əlində olan **$5/ay Cloudflare Workers Paid** planı + **GitHub** tam kifayət edir və əlavə server xərci çıxarmır.

| Cloudflare Xidməti | $5/ay Plana Daxil Olan Limit | BilikLab Üçün Mənası |
|---|---|---|
| **Workers (API)** | 10 milyon sorğu / ay | ~30,000 aktiv şagirdin gündəlik istifadəsi |
| **D1 (SQLite Edge DB)** | **25 milyard** oxuma + **50 milyon** yazma / ay, 5 GB pulsuz (10 GB/DB) | Mövzu/test oxuma əməliyyatları demək olar limitsizdir |
| **R2 (Object Storage)** | 10 GB saxlanc + **0$ egress (trafik)** | Həndəsə fiqurları, kimya sxemləri, İngilis dili **dinləmə (listening) audioları** üçün əvəzsizdir |
| **KV (Key-Value Cache)** | 10 milyon oxuma / ay | Gündəlik liderlik cədvəli, AI cavab keşi, rate limit |
| **AI Gateway** | Pulsuz qat | Gemini / Mistral API sorğularını keşləyir, xərcə nəzarət edir |
| **Pages** | Limitsiz statik trafik | Admin/Kontent paneli + Valideyn hesabat səhifəsi + Landing saytı |

### Cloudflare D1-in Məhdudiyyətləri və Bizim Həllimiz
1. **Daxili Auth yoxdur (Supabase-dən fərqli olaraq):**
   - *Həll:* Workers içində **Hono + JWT (Access + Refresh token)** və **Google / Apple Sign-In + Email/Telefon OTP** qurulacaq. Sadə, sürətli, sıfır vendor lock-in.
2. **SQLite yazma növbəsi (single-writer per DB):**
   - *Həll:* Oxumalar (dərslər, suallar) 95% yükdür və D1-də saniyədə on minlərlə sorğunu rahat qaldırır. Yazmalar (test cavabları) isə hər sualdan sonra yox, **sessiya bitəndə toplu (batch)** göndərilir → yazma yükü 10x azalır.
3. **Gələcəkdə böyük miqyasda (100,000+ aktiv şagird) alternativ:**
   - Bütün DB qatı **Drizzle ORM** üzərindən yazılacaq. Lazım gələrsə 1 günə D1-dən **Neon PostgreSQL / Supabase** və ya **D1 sharding (hər sinif/bölgə üzrə ayrıca DB)** modelinə keçid problemsizdir.

---

## 2. Ümumi Sistem Diaqramı

```mermaid
flowchart TB
    subgraph Client["Mobil Tətbiq (React Native + Expo)"]
        UI["UI Layer (NativeWind + Reanimated)"]
        LocalDB["Local SQLite / MMKV Cache\n(Oflayn dərs + test rejimi)"]
        Latex["KaTeX / MathView Renderer"]
        UI --> LocalDB
        UI --> Latex
    end

    subgraph Edge["Cloudflare Edge ($5/ay)"]
        API["Cloudflare Workers\n(Hono REST API + Zod Validation)"]
        Auth["Auth Middleware\n(JWT + Google/Apple + OTP)"]
        D1[("Cloudflare D1\n(SQLite + Drizzle ORM)")]
        R2[("Cloudflare R2\n(Şəkil, Audio, PDF)")]
        KV[("Cloudflare KV\n(Keş, Rate Limit, Streak)")]
        AIGW["Cloudflare AI Gateway\n(Cavab Keşi + Limit)"]
    end

    subgraph External["Xarici Xidmətlər"]
        LLM["Gemini Flash / Mistral API\n(Yalnız canlı izah + foto ipucu)"]
        Pay["App Store / Google Play IAP\n+ Web Ödəniş (Kapital/m10)"]
        Admin["Cloudflare Pages\n(BilikLab CMS + Valideyn Web Kartı)"]
    end

    Client <-->|"HTTPS / JSON"| API
    Client -->|"Media CDN (0$)"| R2
    API --> Auth
    API --> D1
    API --> KV
    API --> AIGW
    AIGW --> LLM
    API <--> Pay
    Admin <--> API
```

---

## 3. Monorepo Qovluq Arxitekturası (Kodlama Mərhələsində)

Tək developer üçün ən rahat və nizamlı struktur (**pnpm workspaces**):

```text
BilikLab/
├── apps/
│   ├── mobile/                # React Native (Expo Router + TypeScript)
│   │   ├── app/               # Ekranlar: (auth), (onboarding), (tabs), lesson/, exam/
│   │   ├── components/        # Dizayn sistemi komponentləri
│   │   ├── lib/               # API client, offline cache, DİM bal kalkulyatoru
│   │   └── store/             # Zustand state management
│   ├── api/                   # Cloudflare Workers + Hono + Drizzle ORM
│   │   ├── src/routes/        # auth, curriculum, practice, exams, ai, reports, billing
│   │   ├── src/services/      # dimScoring, spacedRepetition, aiTutor, studyPlan
│   │   └── drizzle/           # D1 SQL miqrasiyaları
│   └── web/                   # Cloudflare Pages (Landing + Valideyn Hesabat Linki + Admin CMS)
├── packages/
│   └── shared/                # Paylaşılan TypeScript tipləri, Zod sxemləri, DİM qaydaları
├── docs/                      # Arxitektura, DB sxemi, Dizayn sistemi
└── prototype/                 # İnteraktiv UI prototipi
```

---

## 4. Əsas Mühərriklər (Core Engines)

### A. DİM Bal Hesablama Mühərriki (`packages/shared/dim-scoring.ts`)
- **Buraxılış (300 bal):**
  - Azərbaycan dili: 100 bal (qapalı + açıq + mətn sualları çəki əmsalları ilə)
  - Riyaziyyat: 100 bal (qapalı + açıq hesablama + ətraflı yazılı tipli mərhələli yoxlama)
  - Xarici dil: 100 bal (dinləmə + oxuyub-anlama + qrammatika)
  - Buraxılışda **səhv cavab düzgün cavabı aparmır**.
- **Blok (400 bal — Faza 2):**
  - 3 ixtisas fənni (hər fənnin qrup üzrə çəki əmsalı fərqlidir: məs. I qrupda Riyaziyyat 1.5, Fizika 1.5, Kimya/İnformatika 1.0).
  - Qapalı testlərdə **4 səhv = 1 düz** qaydası tətbiq olunur.

### B. Zəif Mövzu Radarı & Ağıllı Təkrar (Spaced Repetition — SM-2 Lite)
Hər `user_topic_mastery` sətirində saxlanılır:
- `mastery_score` (0–100%)
- `ease_factor` və `next_review_at`
- Şagird mövzuda `< 60%` yığdıqda mövzu **Qırmızı (Zəif)** statusa düşür və 2 gün sonra avtomatik "Bugünkü Plan"a əlavə olunur.
- `>= 85%` yığdıqda təkrar intervalı 3 → 7 → 14 → 30 günə uzanır.

### C. AI Repetitor & 5 AZN Xərc Nəzarəti
1. **Tier 1 (0 AZN — Statik İzah):** Hər sualın bazada hazır `solution_steps_json` (addım-addım həll) və `distractor_notes_json` (niyə digər variant səhvdir) sahəsi var. Şagirdlərin 80%-i elə burada cavabını tapır.
2. **Tier 2 (Keşlənmiş AI):** Eyni sual üçün soruşulan standart izahlar KV-də keşlənir.
3. **Tier 3 (Canlı AI Repetitor):**
   - Free istifadəçi: gündə 2 canlı AI ipucu.
   - Pro istifadəçi (5 AZN/ay): gündə 15 canlı AI sorğusu + 3 foto ilə misal həlli.
   - Model: **Gemini 2.5 Flash / Mistral Small** (Cloudflare AI Gateway üzərindən).
   - **Təhlükəsizlik/Pedagoji Prompt:** AI birbaşa cavabı demir, əvvəlcə **1-ci ipucu** verir, şagird istəyərsə tam addım-addım izah açır; yalnız DİM Azərbaycan kurikulum terminologiyasından istifadə edir.

### D. Oflayn Rejim (Metro & Rayon Dəstəyi)
- Şagirdin seçdiyi sinif və fənlərin mətn/düstur kontenti versiya nömrəsi (`content_version`) ilə cihazda keşlənir.
- İnternet yoxkən şagird dərs oxuya və test işləyə bilir; internet qayıdanda cavablar növbədən (sync queue) Cloudflare API-ə ötürülür.

### E. Müdaxiləsiz (Tamper-Proof) Valideyn Nəzarəti & Avtomatik WhatsApp Sistemi
Valideyn etibarının əsas şərti: **şagird sonradan nömrəni dəyişə və ya bildirişləri söndürə bilməməlidir.**

1. **Unikal Şagird UID (`BL-XXXXX`):**
   - Hər şagird qeydiyyatda unikal qısa kod alır (məs: `BL-48291`). Bu kod şagirdi və valideyn panelini bir-birinə unikal bağlayır.
2. **İki Təsdiq Üsulu (WhatsApp Cloud API + Manual/OTP):**
   - **Üsul 1 — Valideyn Tərəfindən Başladılan WhatsApp Təsdiqi (Ən təhlükəsiz & 0 AZN):** Valideyn öz telefonundan 1 kliklə `wa.me/<BilikLabBot>?text=TESDIQ BL-48291` mesajını göndərir. Cloudflare Workers webhook-u real göndərən nömrəni (`from`) oxuyur, `BL-48291` şagirdi ilə avtomatik eşləşdirir və təsdiqləyir. *(Şagird başqa nömrə yazıb aldada bilmir!)*
   - **Üsul 2 — 6 Rəqəmli OTP Kodu / Manual Təsdiq:** Profildə daxil edilən valideyn nömrəsinə 6 rəqəmli təsdiq kodu göndərilir (və ya admin/manual təsdiq). Təsdiq zamanı valideyn **4 rəqəmli Valideyn PIN-i** təyin edir.
3. **Avtomatik Kilidləmə (`is_locked = 1`):**
   - Təsdiq tamamlanan kimi valideyn nömrəsi və bildiriş ayarları **şagird tətbiqində kilidlənir (read-only)**.
   - Şagird nömrəni dəyişə, hesabatı dayandıra və ya əlaqəni silə bilməz. Dəyişiklik yalnız **mövcud valideyn nömrəsinə gedən WhatsApp təsdiqi + Valideyn PIN-i** və ya valideynin öz unikal panelindən edilə bilər.
4. **Avtomatik Hesabat Göndərilməsi (Cloudflare Workers Cron Trigger):**
   - Hər bazar günü saat `20:00 (Asia/Baku)` Workers Cron avtomatik işə düşür və bütün təsdiqlənmiş valideynlərə WhatsApp üzərindən həftəlik hesabat + **unikal Valideyn Paneli linki** (`biliklab.az/p/<parent_portal_token>`) göndərir.
   - Şagird ardıcıl 3 gün daxil olmadıqda da valideynə avtomatik xatırlatma gedir (istəyə bağlı).
5. **Unikal Valideyn Web Paneli (`apps/web` — Cloudflare Pages):**
   - Valideyn ayrıca app yükləmədən öz unikal linkindən (və ya UID + telefon OTP ilə) girib övladının real-time dərs vaxtını, DİM proqnoz balını, zəif mövzularını görür və bildiriş tezliyini (Həftəlik / 3 gündən bir / Yalnız sınaqlar) özü idarə edir.

### F. Onboarding Məqsəd Təqdimatı & Video Tutorial
- İlk açılışda şagirdə BilikLab-ın iş prinsipi (3 qısa kart) və **45–60 saniyəlik Video Tutorial** göstərilir.
- Video fayl **Cloudflare R2** üzərindən MP4/HLS kimi yayımlanır (**0$ trafik xərci**) və şagird istədiyi vaxt Profil → "İstifadə qaydası" bölməsindən təkrar baxa bilir.

### G. Adaptiv Diaqnostika & 5–8-ci Sinif "Baza Körpüsü" (Knowledge Graph)
- **Adaptiv Başlanğıc Testi (Hər fənn üçün 10–12 sual):** Səviyyə 2-dən (8–9-cu sinif) başlayır; düz cavabda Səviyyə 3-ə (10–11-ci sinif DİM), səhv cavabda Səviyyə 1-ə (5–7-ci sinif baza) enərək şagirdin real səviyyəsini ~6 dəqiqəyə müəyyən edir.
- **3 Avtomatik Tədris Rejimi (`user_subject_profiles.placement_level`):**
  - `foundation` (0–45%): 5–8-ci sinif "Baza Körpüsü" (10–15 kritik təməl mövzu) + asan məşqlər.
  - `standard` (46–75%): 9–11-ci sinif DİM proqramı + yalnız zəif çıxan baza mövzularının avtomatik əlavə olunması.
  - `advanced` (76–100%): Təməl mövzular avtomatik "Keçildi" işarələnir; birbaşa çətin DİM açıq/situasiya suallarına və sınaqlara fokus.
- **Ön-şərt Bilik Ağacı (`topics.prerequisite_topic_ids_json`):** Şagird istənilən 9–11-ci sinif mövzusunda ilişərsə, sistem avtomatik 5–8-ci sinifdən müvafiq 5 dəqiqəlik "Baza Yeniləmə" kartını önünə gətirir.

---

## 5. Təhlükəsizlik və Performans Prinsipləri
- **Rate Limiting:** Cloudflare KV ilə IP + UserID üzrə limit (AI endpoint-lərində sui-istifadənin qarşısını almaq üçün).
- **Şifrələmə:** Şifrələr PBKDF2/scrypt (Web Crypto API — Workers-də native), tokenlər qısa ömürlü JWT (15 dəq) + HttpOnly/SecureStore Refresh Token (30 gün).
- **İmtahan Dürüstlüyü:** Sınaq sualları cavab açarları olmadan göndərilir; qiymətləndirmə yalnız serverdə (`POST /exams/attempts/:id/submit`) aparılır.
