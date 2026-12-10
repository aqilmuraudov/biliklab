/**
 * Azərbaycan dili sıra şəkilçisi (ahəng qanunu): 1-ci, 3-cü, 6-cı, 9-cu, 10-cu, 40-cı, 100-cü …
 * Son tələffüz olunan sözün sait ahənginə görə seçilir.
 */
const UNITS = ['', 'ci', 'ci', 'cü', 'cü', 'ci', 'cı', 'ci', 'ci', 'cu'];
const TENS = ['', 'cu', 'ci', 'cu', 'cı', 'ci', 'cı', 'ci', 'ci', 'cı'];

export function ordinalSuffixAz(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  if (abs === 0) return 'cı'; // sıfırıncı
  if (abs % 10 !== 0) return UNITS[abs % 10];
  if (abs % 100 !== 0) return TENS[(abs % 100) / 10];
  if (abs % 1000 !== 0) return 'cü'; // yüz
  return 'ci'; // min
}

/** `ordinalAz(9)` → "9-cu", `ordinalAz(11)` → "11-ci". */
export function ordinalAz(n: number): string {
  return `${n}-${ordinalSuffixAz(n)}`;
}

/** Qrup nömrəsi → Roma rəqəmi (I–V). */
export function romanGroup(group: number): string {
  return ['I', 'II', 'III', 'IV', 'V'][group - 1] ?? String(group);
}
