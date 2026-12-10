# BilikLab — "Gentle" Dizayn Sistemi (v2, 2026-12-09)

> Bu sənəd `docs/03-design-system.md` və `design/stitch-export` ("Obsidian/Liquid Glass") sənədlərini **əvəz edir**.
> İstinad üslubu: Gentler Streak tətbiqinin vizual dili (isti, sakit, illüstrasiyalı, "balans" fəlsəfəsi).
> Onun brendini, maskotunu və ya ekranlarını kopyalamırıq — bizim maskotumuz **Bilo** (cücərtili narıncı kolba).

## 1. Fəlsəfə
- **Təzyiqsiz hazırlıq.** Şagird imtahan stresi altındadır. Tətbiq "daha çox, daha çox" demir; "bu gün balansdasan" deyir. Az oxumaq da, həddən artıq oxumaq da göstərilir (BalanceBar).
- **Bir ekran — bir fikir — bir əsas düymə.** Narıncı `Button variant="primary"` ekranda yalnız 1 dəfə.
- **Real məlumat və ya dürüst boş vəziyyət.** Uydurma rəqəm, demo ad, "fallback 72%" QADAĞANDIR. Məlumat yoxdursa `EmptyState` (maskot + 1 cümlə + 1 düymə).
- **Sıfır texniki jarqon.** "Keş", "AZN xərc", model adı, "Tier", "API", "fallback", "mastery", "placement" şagirdə görünmür.

## 2. Tokenlər — yeganə mənbə `apps/mobile/src/theme/tokens.ts`
| Rol | Light | Dark | İstifadə |
|---|---|---|---|
| `canvas` | #FBFAF8 | #141311 | Ekran fonu |
| `card` | #F3F2EF | #22211E | Dolğun kartlar (kölgəsiz) |
| `surface` | #FFFFFF | #1C1B19 | Ağ kart (boz kart içində), seçilmiş seqment |
| `hairline` | #ECEAE6 | #2E2C29 | Ayırıcı xətt, boş zolaq |
| `text` / `textSecondary` / `textTertiary` | #1C1B19 / #6F6B66 / #A29D97 | … | Mətn iyerarxiyası |
| `accent` | #F2743A | #FF844A | Brend, əsas düymə, aktiv tab — **yeganə vurğu** |
| `positive` | #2FB466 | #45C97B | Düzgün cavab, balans zonası, təsdiq |
| `negative` | #E5484D | #F2666A | Səhv cavab, həddən artıq yük |
| `sun` | #FFC531 | … | İllüstrasiya, "orta" gün nöqtəsi |

Fənn rəngləri (`subjectColor(id)`): Riyaziyyat göy `#4C7DF0`, Azərbaycan dili firuzəyi `#11A397`, İngilis dili bənövşəyi `#9B6BF2`. **Yalnız kiçik vurğu**: nöqtə, ikon, tərəqqi xətti. Fon/düymə rəngi kimi işlədilmir.

## 3. Tipoqrafiya — Inter, 8 variant (`<Txt variant=…>`)
`display` 44 · `title1` 28 · `title2` 22 · `title3` 17 · `body` 16 · `callout` 15 · `footnote` 13 · `caption` 11.
Başqa font ölçüsü yazılmır. Rəqəmlər `tabular`. Böyük rəqəm + kiçik vahid → `<Metric>`.

## 4. Forma
- Boşluq: 4/8/12/16/20/24/32/48 (`space.*`). Ekran kənarı 20. Bölmələr arası `space.xxl` (32).
- Radius: kart 24, kontrol 16, pill 999.
- Kölgə: yalnız üzən elementlər (tab bar, sheet). Kartlar **kölgəsiz**, çərçivəsiz (yalnız `surface` tonu 1px hairline).
- Toxunma sahəsi ≥ 48.
- İkonlar: `lucide-react-native`, 18–20px, stroke 2. Emoji yoxdur.

## 5. Komponentlər — `apps/mobile/src/ui`
`Screen` (qabıq, başlıq, hero, tab boşluğu) · `Txt` · `Card` · `Button` (primary/positive/secondary/ghost) · `ListRow` · `Chip` · `SegmentedControl` · `IconButton` · `Avatar` · `SectionHeader` · `ProgressLine` · `BalanceBar` · `Metric` + `minutesToParts` · `Mascot` (happy/calm/cheer/think) · `SkyHero` · `EmptyState`.

Qadağan: `src/components/AuraBackdrop`, `GradientButton`, köhnə `Card`/`Button`, şüşə (rgba) fonlar, qradiyent düymələr, xam hex/rgba, xam `fontSize`, `fontWeight`.

## 6. Naviqasiya
3 tab üzən pill bar: **Bu gün** · **Öyrən** · **İnkişaf**. Profil — yuxarı sağdakı `Avatar` → modal `/profile`.
Məşq (`/practice`), dərs, imtahan (`/exam/[id]`), diaqnostika (`/diagnostic`) — tab bar-sız tam ekran stack.

## 7. Maskot (Bilo) istifadəsi
- `happy`: salam, boş başlanğıc. `cheer`: uğur, düzgün cavab seriyası, balans. `think`: yüklənmə, sual, səhv analizi. `calm`: istirahət, boş vəziyyət.
- Hər ekranda ən çox 1 maskot. Dekorasiya üçün deyil — emosional kontekst üçün.

## 8. Mətn tonu (Azərbaycan dili)
- "Sən" müraciəti, qısa cümlələr, təşviq, günahlandırma yox ("Səhv etdin" → "Bu dəfə alınmadı — izaha bax").
- Sıra şəkilçiləri düzgün: 1-ci, 2-ci, 3-cü, 4-cü, 5-ci, 6-cı, 7-ci, 8-ci, 9-cu, 10-cu, 11-ci. `ordinalAz(n)` köməkçisindən istifadə et.
