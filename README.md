# BilikLab

**Azərbaycan abituriyentləri (9–11-ci siniflər) üçün DİM qəbul və buraxılış imtahanına tam fərdiləşdirilmiş mobil repetitor tətbiqi.**

## Məqsəd
Aylıq 500–800 AZN repetitor xərcini minimuma endirərək **ayda cəmi 5 AZN** qarşılığında hər bir şagirdə sistemli dərs, DİM standartlı testlər, ağıllı səhv təhlili və AI repetitor dəstəyi təqdim etmək.

## Layihə Mərhələləri
- **Faza 0 (Hazırkı mərhələ):** Sistem arxitekturası, Cloudflare D1 verilənlər bazası sxemi, UI/UX dizayn sistemi və interaktiv mobil prototip.
- **Faza 1 (MVP — Buraxılış Pro):** 9 və 11-ci sinif Buraxılış fənləri (**Azərbaycan dili, Riyaziyyat, İngilis dili**).
- **Faza 2 (Blok Genişlənməsi):** I–V qəbul qrupları (RK/Rİ, DT/TC altqrupları daxil).
- **Faza 3 (Tam Ekosistem):** İxtisas seçimi proqnozu, dostla 1v1 test dueli, tam avtomatlaşdırılmış valideyn hesabatları.

## Texnoloji Stack
- **Mobil Tətbiq:** React Native (Expo + TypeScript + NativeWind) — iOS & Android
- **Backend API:** Cloudflare Workers + Hono (TypeScript)
- **Verilənlər Bazası:** Cloudflare D1 (SQLite Edge + Drizzle ORM)
- **Fayl & Media Saxlanc:** Cloudflare R2 (şəkillər, qrafiklər, İngilis dili dinləmə audioları — 0$ çıxış trafiki)
- **Keş & Rate Limit:** Cloudflare KV
- **AI Gateway:** Cloudflare AI Gateway → Gemini Flash / Mistral (keşlənmiş cavablar + aşağı xərc)

## Sənədlər
1. [Sistem Arxitekturası](docs/01-architecture.md)
2. [Verilənlər Bazası Sxemi (İzah)](docs/02-database-schema.md) & [SQL Miqrasiya](docs/02-database-schema.sql)
3. [UI/UX Dizayn Sistemi](docs/03-design-system.md)
4. [İnteraktiv Mobil Prototip](prototype/index.html)
