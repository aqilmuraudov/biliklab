/**
 * Tusinin həll müraciətlərində son nəticəni verməməsi üçün deterministik qoruyucular.
 *
 * Prompt təlimatı modelin davranışını azaldır, amma zəmanət vermir. Şagirdin
 * cavabı kopyalamaması üçün mətn səviyyəsində ikinci qat: yekun `x = 13`,
 * `cavab: 13` və arifmetik yoxlama sətri nəticəsizləşdirilir. Aralıq addımlar
 * (`2x = 14`, `x − 8 = 5`) toxunulmaz qalır — izahın məntiqi pozulmasın.
 */

/** Şagird konkret tənlik/ifadə verib həllini istəyirmi. */
export function looksLikeSolveRequest(prompt: string): boolean {
  const text = prompt.trim();
  if (!text) return false;

  // Hərf və bərabərlik işarəsi birlikdə olmalıdır: "2x + 7 = 21", "3(x − 2) = 5".
  if (!/[a-zA-Z]/.test(text) || !text.includes('=')) return false;

  return /(həll|hesabla|tap|cavabı|kökünü|necə\s+(?:həll|tap))/i.test(text);
}

/**
 * Yekun nəticə: `x = 13`, `x = -2,5`, `x₁ = 3`. Əməliyyatla davam edən ifadələr
 * (`x = 5 + 8`) aralıq addımdır, yekun nəticə sayılmır.
 */
const FINAL_VARIABLE_RESULT =
  /\bx(?:_?[12₁₂])?\s*=\s*[−-]?\s*\d+(?:[.,]\d+)?(?!\s*[+\-−*/·]\s*\d)/g;

/** "Cavab: 13", "Nəticə = 13" kimi birbaşa nəticə açıqlamaları. */
const ANSWER_PATTERN = /\b(?:cavab|cavabı|nəticə)\s*[:=–-]\s*[−-]?\s*\d+(?:[.,]\d+)?/gi;

/** Arifmetik yoxlama sətri: "Yoxlama: 2·7 + 7 = 21". */
const VERIFICATION_PATTERN = /\byoxlama\s*:\s*[^\n]*/gi;

const FINAL_NUDGE = ' Son addımı özün tamamla: nəticəni tap və yerinə qoyaraq yoxla.';

/**
 * Mətndəki yekun nəticəni gizlədir. Dəyişiklik olubsa sonuna şagirdi son addımı
 * özü tamamlamağa yönəldən cümlə əlavə olunur.
 */
export function redactFinalAnswer(text: string): string {
  let out = text.replace(VERIFICATION_PATTERN, ' ').replace(ANSWER_PATTERN, 'cavabı özün tap');

  // Yalnız son `x = ...` yekun nəticədir; əvvəlkilər həll addımıdır.
  const matches = [...out.matchAll(FINAL_VARIABLE_RESULT)];
  const last = matches[matches.length - 1];
  if (last !== undefined && last.index !== undefined) {
    const label = last[0].split('=')[0].trimEnd();
    out = `${out.slice(0, last.index)}${label} = ?${out.slice(last.index + last[0].length)}`;
  }

  const cleaned = out
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .trim();

  if (cleaned === text.trim()) return text;
  return `${cleaned}${FINAL_NUDGE}`;
}
