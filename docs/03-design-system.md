> ⚠️ Köhnəlib (2026-12-09) — aktual sistem: `docs/04-design-system-gentle.md`.

# BilikLab — UI/UX Dizayn Sistemi (v1.0)

## 1. Dizayn Fəlsəfəsi
BilikLab 15–17 yaşlı abituriyentlər üçün hazırlanır — uşaq bağçası kimi həddən artıq bəzəkli yox, universitet imtahanı kimi soyuq və qorxuducu da yox.
- **Tərz:** *Sakit Akademik + Ağıllı Fokus* (Brilliant.org aydınlığı + Apple iOS yumşaqlığı).
- **Gecə Oxuma Rahatlığı:** Abituriyentlərin böyük hissəsi axşam 21:00–01:00 arası oxuyur; buna görə **Gündüz (İlıq Kağız)** və **Gecə (Dərin Göy Slate)** rejimləri eyni dərəcədə yüksək kontrastlı və göz yormayan qurulub.
- **Diqqət Yayındırmamaq:** Hər ekranda **1 əsas hərəkət (Primary CTA)** var. Test zamanı lazımsız menyular gizlənir.

---

## 2. Rəng Palitrası (Design Tokens)

### Əsas & Semantik Rənglər
| Token | Gündüz (Light) | Gecə (Dark) | İstifadə sahəsi |
|---|---|---|---|
| `--bg-canvas` | `#F6F8FB` | `#0B1120` | Əsas ekran fonu (gözü yormayan kağız / gecə tonu) |
| `--bg-surface` | `#FFFFFF` | `#131C31` | Kartlar, sual blokları, alt menyu |
| `--bg-subtle` | `#EEF2F7` | `#1B2640` | İkincil çiplər, input fonu, düstur qutusu |
| `--border-default` | `#E2E8F0` | `#24324D` | Kart çərçivələri (1px incə xətt) |
| `--text-primary` | `#0F172A` | `#F1F5F9` | Başlıqlar, sual mətni |
| `--text-secondary` | `#475569` | `#94A3B8` | İzahlar, meta-məlumatlar |
| `--brand-primary` | `#2563EB` | `#3B82F6` | Əsas düymələr, aktiv tab, tərəqqi xətti |
| `--brand-soft` | `#EFF6FF` | `#172554` | Aktiv seçim fonu |
| `--accent-streak` | `#F59E0B` | `#FBBF24` | Günlük ardıcıllıq (Streak), XP, Pro nişanı |
| `--status-success` | `#10B981` | `#34D399` | Düzgün cavab, tamamlanmış mövzu |
| `--status-error` | `#EF4444` | `#F87171` | Səhv cavab, zəif mövzu radarı |

### Fənn Rəng Kodları (Buraxılış MVP)
- **Riyaziyyat:** `#2563EB` (Kobalt Göy)
- **Azərbaycan dili:** `#0D9488` (Zümrüd Firuzəyi)
- **İngilis dili:** `#7C3AED` (İris Bənövşəyi)

---

## 3. Tipoqrafika (Azərbaycan Əlifbası Tam Dəstəyi)
`ə, ı, ö, ü, ğ, ş, ç` hərflərinin mobil ekranlarda qırılmadan, təmiz görünməsi kritikdir:
- **Başlıqlar:** `Plus Jakarta Sans` (SemiBold 600 / Bold 700)
- **Əsas Mətn & Testlər:** `Inter` (Regular 400 / Medium 500 / SemiBold 600), minimum `15px` (sual mətni `16px`, sətir aralığı `1.55`)
- **Düsturlar, Ballar & Taymer:** `JetBrains Mono` / `KaTeX` (`tabular-nums` ilə rəqəmlər titrəmir)

---

## 4. Ölçü, Radius və Toxunma Standartları
- **Grid:** 4pt sistem (`8, 12, 16, 20, 24px`).
- **Ekran kənar boşluğu:** `20px`.
- **Kart radiusu:** `18px` (böyük kartlar), `14px` (variant düymələri), `999px` (pill/çiplər).
- **Minimum toxunma sahəsi:** `48x48px` (tək əllə rahat basmaq üçün, xüsusən test variantlarında).

---

## 5. Naviqasiya & Ekran Axını (4 Tablı Təmiz Struktur)

1. **Onboarding (İlk giriş — 3 mərhələli axın):**
   - **Addım 1 — Tanıtım & Video Tutorial:** BilikLab-ın məqsədi (ayda 5 AZN-lə tam DİM hazırlığı), 3 addımlıq iş prinsipi və **45 saniyəlik Video Tutorial** kartı (*"İzlə"* / *"Keç"*).
   - **Addım 2 — Fərdi DİM Planı:** Sinif (9 / 10 / 11) + Qrup (I–V) seçimi → Hədəf bal slayderi.
   - **Addım 3 — Valideyn WhatsApp Təsdiqi (1 dəfəlik):** Şagirdin unikal **UID (`BL-48291`)** kodu + valideyn nömrəsi daxil edilir → WhatsApp OTP və ya 1-klik `wa.me` təsdiqi ilə **kilidlənir**.
2. **Tab 1 — Bu gün (Ana Ekran):**
   - Üst panel: Salamlama + Streak 🔥 + Pro/Free status
   - **İmtahan Sayğacı & Proqnoz Bal Kartı:** *"DİM Buraxılışa 112 gün · Cari proqnoz: 224 / 300"*
   - **Bugünkü Planım (Checklist):** 1 Mikro-dərs (7 dəq) + 1 Mövzu testi (10 sual) + 1 Zəif mövzu təkrarı
   - **Zəif Mövzu Radarı:** Qırmızı/narıncı işarəli 2 prioritet mövzu → 1 toxunuşla məşqə başla
3. **Tab 2 — Öyrən (Mövzu Xəritəsi & Mikro-Dərs):**
   - Fənn seçici pill-lər (Riyaziyyat · Az. dili · İngilis dili)
   - DİM bölmələri üzrə vizual yol xəritəsi (tamamlanmış / cari / kilidli)
   - **Mikro-Dərs Oxuyucusu:** Sürüşdürülən (card-by-card) qısa izah + təmiz düstur qutusu + nümunə həlli + 1 sürətli checkpoint sualı
4. **Tab 3 — Məşq & Sınaq (Test Mühərriki):**
   - Sürətli rejimlər: *Günün 10 sualı*, *Zəif mövzular*, *Tam Buraxılış Sınağı (85 sual / 3 saat)*
   - **Test Ekranı:** Sual tərəqqi xətti, taymer, təmiz A–E variantları (və ya açıq cavab klaviaturası)
   - **Dərhal Rəy Paneli:** Səhv edildikdə qırmızı vurğu → hazır **Addım-addım izah** → əlavə kömək üçün **"AI Repetitordan ipucu al"** çekmecəsi (drawer)
5. **Tab 4 — Profil, Video Bələdçi & Müdaxiləsiz Valideyn Nəzarəti:**
   - Unikal Şagird UID nişanı (`ID: BL-48291`) + Həftəlik dərs qrafiki
   - **🔒 Kilidli Valideyn Nəzarəti Kartı:** Təsdiqlənmiş valideyn nömrəsi (`+994 50 *** ** 67`), *"Avtomatik WhatsApp · Hər bazar 20:00"* statusu, şagird üçün **redaktə kilidi** (*"Dəyişiklik yalnız valideyn PIN-i və WhatsApp təsdiqi ilə mümkündür"*).
   - **Unikal Valideyn Paneli (Web / Önizləmə):** Hər şagirdin UID-sinə bağlı ayrıca valideyn paneli — real-time nəticələr, zəif mövzular və yalnız valideynin dəyişə bildiyi bildiriş tezliyi.
   - **İstifadə Qaydası (Video Tutorial):** İstənilən vaxt yenidən izləmək üçün.
   - **BilikLab Pro (5 AZN/ay)** kartı — şəffaf, aqressiv pop-up-sız abunəlik.
