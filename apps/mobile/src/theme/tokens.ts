/**
 * BilikLab "Gentle" dizayn sistemi — yeganə vizual həqiqət mənbəyi (mobil).
 *
 * Prinsiplər (bax docs/04-design-system-gentle.md):
 *  - İsti, açıq kətan; kartlar kölgəsiz, dolğun boz səthlərdir.
 *  - Bir əsas vurğu rəngi (narıncı). Yaşıl = yaxşı/balans, qırmızı = həddən artıq/səhv. Başqa heç nə.
 *  - Böyük, qalın rəqəmlər + kiçik vahidlər. 8 ölçülük tipoqrafik şkala — başqa ölçü yoxdur.
 *  - Hər ekranda 1 əsas hərəkət.
 */

export type ThemeMode = 'light' | 'dark';

const light = {
  // Səthlər
  canvas: '#FBFAF8',
  surface: '#FFFFFF',
  card: '#F3F2EF',
  cardPressed: '#EAE8E4',
  hairline: '#ECEAE6',
  // İkinci dərəcəli düymə/ikon fonu — həm kətanda, həm kartın üstündə görünür
  control: '#E8E6E2',
  controlPressed: '#DCD9D4',

  // Mətn
  text: '#1C1B19',
  textSecondary: '#6F6B66',
  textTertiary: '#A29D97',
  textOnAccent: '#FFFFFF',

  // Vurğu (brend)
  accent: '#F2743A',
  accentPressed: '#DE6128',
  accentSoft: '#FDEBE1',

  // Semantik
  positive: '#2FB466',
  positiveSoft: '#E2F5E9',
  negative: '#E5484D',
  negativeSoft: '#FCE6E6',
  sun: '#FFC531',

  // Səma səhnəsi (hero illüstrasiyası)
  skyTop: '#D9E9F6',
  skyBottom: '#FBFAF8',
  cloud: '#FFFFFF',

  // Təbaşir lövhəsi (riyaziyyat aləti)
  board: '#21332C',
  boardEdge: '#6B4A2F',
  chalk: '#F4F1E6',
  chalkDim: '#9FB3A8',
  chalkAccent: '#FFC531',

  // Naviqasiya
  // Maye şüşə: az rəngli, çox blur — altdakı məzmun görünür
  tabBar: 'rgba(255, 255, 255, 0.12)',
  tabBarBorder: 'rgba(255, 255, 255, 0.7)',
  glassHighlight: 'rgba(255, 255, 255, 0.55)',
  tabIndicator: 'rgba(242, 116, 58, 0.16)',
  scrim: 'rgba(28, 27, 25, 0.32)',
  shadow: '#1C1B19',
} as const;

const dark: Record<keyof typeof light, string> = {
  canvas: '#141311',
  surface: '#1C1B19',
  card: '#22211E',
  cardPressed: '#2B2926',
  hairline: '#2E2C29',
  control: '#312F2B',
  controlPressed: '#3B3935',

  text: '#F4F2EE',
  textSecondary: '#A8A39C',
  textTertiary: '#77726B',
  textOnAccent: '#FFFFFF',

  accent: '#FF844A',
  accentPressed: '#F2743A',
  accentSoft: '#3A2418',

  positive: '#45C97B',
  positiveSoft: '#173222',
  negative: '#F2666A',
  negativeSoft: '#3A1D1E',
  sun: '#FFCC4D',

  skyTop: '#1E2A38',
  skyBottom: '#141311',
  cloud: '#2A3746',

  board: '#16211D',
  boardEdge: '#3A2E24',
  chalk: '#EDEAE0',
  chalkDim: '#6E8078',
  chalkAccent: '#FFD166',

  tabBar: 'rgba(30, 29, 27, 0.08)',
  tabBarBorder: 'rgba(255, 255, 255, 0.14)',
  glassHighlight: 'rgba(255, 255, 255, 0.12)',
  tabIndicator: 'rgba(255, 132, 74, 0.2)',
  scrim: 'rgba(0, 0, 0, 0.55)',
  shadow: '#000000',
};

export const palettes = { light, dark } as const;
export type Palette = Record<keyof typeof light, string>;

/** Fənn rəngləri — bir-birindən və semantik rənglərdən aydın seçilir. Yalnız kiçik vurğularda (nöqtə, ikon, zolaq). */
export const subjectColors = {
  math: { light: '#4C7DF0', dark: '#7198F5' },
  az_lang: { light: '#11A397', dark: '#3CC2B5' },
  english: { light: '#9B6BF2', dark: '#B593F7' },
} as const;

/** Şrift ailələri (Inter — Azərbaycan hərfləri ə, ğ, ı, ö, ş, ü, ç tam dəstəklənir). */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
} as const;

/**
 * Tipoqrafik şkala — tətbiqdə yalnız bu 8 variant istifadə olunur.
 * display: böyük rəqəmlər (bal, dəqiqə) · title1: ekran başlığı · title2: bölmə hero başlığı
 * title3: kart başlığı · body: əsas mətn/sual · callout: düymə, sətir · footnote: izah · caption: kiçik etiket
 */
export const type = {
  display: { fontFamily: fonts.heavy, fontSize: 44, lineHeight: 48, letterSpacing: -1.2 },
  title1: { fontFamily: fonts.heavy, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  title2: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  title3: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  callout: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: -0.1 },
  footnote: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  caption: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
} as const;
export type TypeVariant = keyof typeof type;

/** 4pt boşluq şkalası. Ekran kənarı = space.screen. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  screen: 20,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/** Minimum toxunma sahəsi. */
export const hitSize = 48;

/** Yalnız üzən elementlər (tab bar, sheet, əsas düymə) kölgə alır. Kartlar kölgəsizdir. */
export function floatingShadow(p: Palette, isDark: boolean) {
  return {
    shadowColor: p.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isDark ? 0.4 : 0.08,
    shadowRadius: 24,
    elevation: 8,
  } as const;
}

/**
 * Rəngi qaraldır (mənfi) və ya açır (müsbət) — 3D düymə kənarı, kölgə tonu üçün.
 * `amount` -1..1 aralığında: -0.22 = 22% qara qarışıq.
 */
export function shade(hex: string, amount: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const target = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  const mix = (v: number) => Math.round(v + (target - v) * k);
  const to = (v: number) => mix(v).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Hex rəngə şəffaflıq əlavə edir (#RRGGBB → rgba). İkon plitələri və yumşaq fonlar üçün. */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
