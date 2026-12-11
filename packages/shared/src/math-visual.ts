/**
 * Sual mətnindən canlı lövhə üçün rəqəmləri çıxarır.
 *
 * Məqsəd: şagird səhv cavabdan sonra "Lövhədə bax" basanda eyni rəqəmlərlə
 * faiz zolağı və ya tənlik tərəzisi açılsın. Burada yalnız sadə, yoxlanıla bilən
 * şablonlar tanınır — tanınmayan sual üçün `null` qaytarılır və düymə göstərilmir.
 */

export type MathVisualSpec =
  | { kind: 'percent'; total: number | null; percent: number }
  | { kind: 'linear'; a: number; b: number; c: number }
  | { kind: 'quadratic'; a: number; b: number; c: number };

/** LaTeX/markdown qalıqlarını və tipografik işarələri sadələşdirir. */
export function normalizeMathPrompt(raw: string): string {
  return raw
    .replace(/\$/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseFloat(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

/** "250-in 20%-i" və ya "20% endirim" kimi suallar. */
function parsePercent(text: string): MathVisualSpec | null {
  const percentMatch = text.match(/(-?\d+(?:[.,]\d+)?)\s*%/);
  if (!percentMatch) return null;

  const percent = toNumber(percentMatch[1]);
  if (percent === null || percent <= 0 || percent > 100) return null;

  // Faiz işarəsindən əvvəl gələn və faizin özü olmayan ən böyük ədəd bazadır.
  const before = text.slice(0, percentMatch.index ?? 0);
  const numbers = [...before.matchAll(/-?\d+(?:[.,]\d+)?/g)]
    .map((match) => toNumber(match[0]))
    .filter((value): value is number => value !== null && value > 0 && value !== percent);

  const total = numbers.length > 0 ? Math.max(...numbers) : null;

  // Bazanın mənasız dərəcədə böyük olması (il, variant nömrəsi) şübhə doğurur.
  if (total !== null && total > 100000) return { kind: 'percent', total: null, percent };

  return { kind: 'percent', total, percent };
}

/**
 * `y = x² - 4x + 3`, `2x^2 + 3x - 1`, `x² - 5x + 6 = 0` kimi kvadrat ifadələr.
 * Yalnız bərabərlik (və ya heç nə) qəbul olunur: bərabərsizlik və `3x² = 12`
 * kimi sağ tərəfi sıfırdan fərqli tənliklər qrafik üçün açılmır.
 */
function parseQuadratic(text: string): MathVisualSpec | null {
  const head = text.match(/(-?\d*)\s*x\s*(?:\^\s*2|²)/i);
  if (!head) return null;

  const rawCoefficient = head[1].trim();
  const a =
    rawCoefficient === '' ? 1 : rawCoefficient === '-' ? -1 : toNumber(rawCoefficient);
  if (a === null || a === 0 || Math.abs(a) > 10) return null;

  const rest = text.slice((head.index ?? 0) + head[0].length);
  let b = 0;
  let c = 0;
  let tail = rest;

  const linear = tail.match(/^\s*([+-])\s*(\d*)\s*x(?![²\w])/i);
  if (linear) {
    const value = linear[2] === '' ? 1 : toNumber(linear[2]);
    if (value === null || value > 30) return null;
    b = linear[1] === '-' ? -value : value;
    tail = tail.slice(linear[0].length);
  }

  const constant = tail.match(/^\s*([+-])\s*(\d+(?:[.,]\d+)?)/);
  if (constant) {
    const value = toNumber(constant[2]);
    if (value === null || value > 100) return null;
    c = constant[1] === '-' ? -value : value;
    tail = tail.slice(constant[0].length);
  }

  // Simvolik əmsal (k, b, c ...) varsa qrafik yanlış olar: "x² + bx + 12".
  if (/^\s*[+-]\s*[a-zA-Z]/.test(tail)) return null;
  // Bərabərsizlik, ikinci x termini və sıfırdan fərqli sağ tərəf qrafikə uyğun deyil.
  if (/[<>≤≥]/.test(tail)) return null;
  if (/x\s*(?:\^\s*2|²)/i.test(tail)) return null;
  if (/=\s*[^\s0]/.test(tail)) return null;

  return { kind: 'quadratic', a, b, c };
}

/**
 * `3x + 2 = 17`, `2x = 8`, `x - 5 = 3`, `-x + 4 = 1` kimi xətti tənliklər.
 * Kvadrat ifadələr `parseQuadratic` ilə ayrıca tanınır.
 */
function parseLinear(text: string): MathVisualSpec | null {
  if (/x\s*\^?\s*2|x²/i.test(text)) return null;
  // Loqarifm, triqonometriya, kök, dərəcə və modul işarəli ifadələr xətti tənlik deyil.
  if (/(log|ln|lg|sin|cos|tan|tg|ctg|cot|√|π|°|\^|\|)/i.test(text)) return null;

  const match = text.match(/(-?\d*)\s*[xX]\s*(?:([+-])\s*(\d+(?:[.,]\d+)?))?\s*=\s*(-?\d+(?:[.,]\d+)?)/);
  if (!match) return null;

  const rawCoefficient = match[1].trim();
  const coefficient =
    rawCoefficient === '' ? 1 : rawCoefficient === '-' ? -1 : toNumber(rawCoefficient);
  const sign = match[2] === '-' ? -1 : 1;
  const constant = toNumber(match[3]) ?? 0;
  const right = toNumber(match[4]);

  if (coefficient === null || coefficient === 0 || right === null) return null;
  if (Math.abs(coefficient) > 20 || Math.abs(constant) > 100 || Math.abs(right) > 1000) return null;

  return { kind: 'linear', a: coefficient, b: sign * constant, c: right };
}

/** Sual mətnindən lövhə üçün rəqəmləri çıxarır; tanınmasa `null`. */
export function parseMathVisual(rawPrompt: string): MathVisualSpec | null {
  const text = normalizeMathPrompt(rawPrompt);
  if (!text) return null;

  return parsePercent(text) ?? parseQuadratic(text) ?? parseLinear(text);
}
