import type { QuestionOption, QuestionType } from '@biliklab/shared';

/**
 * API cavab formatları (bax apps/api/src/lib/evaluator.ts):
 *  - mcq: "B" və ya { key: "B" }
 *  - open_numeric: 12.5 (rəqəm və ya rəqəm mətn)
 *  - open_multi: ["a", "b"] və ya { values: [...] }
 *  - matching: { pairs: { sol: "sağ" } }
 *  - open_structured: "mətn" və ya { text: "mətn" }
 */

/** Düzgün cavabı ekranda göstərmək üçün sadə mətnə çevirir. */
export function answerToText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Bəli' : 'Xeyr';

  if (Array.isArray(value)) {
    return value.map((item) => answerToText(item)).join(', ');
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.key === 'string') return record.key;
    if (record.value !== undefined) return answerToText(record.value);
    if (Array.isArray(record.values)) return answerToText(record.values);
    if (typeof record.text === 'string') return record.text;
    if (record.pairs !== undefined) return answerToText(record.pairs);
    const pairs = Object.entries(record)
      .map(([left, right]) => `${left} → ${answerToText(right)}`)
      .join(', ');
    return pairs;
  }

  return String(value);
}

/** Variant açarı → variant mətni. Açar tapılmasa açarın özü qaytarılır. */
export function optionText(options: QuestionOption[] | null, key: string): string {
  if (!options) return key;
  const match = options.find((option) => option.key === key);
  return match ? match.text : key;
}

/** Cavab boşdurmu (düyməni aktivləşdirmək üçün). */
export function isAnswerBlank(answer: unknown, questionType: QuestionType): boolean {
  if (questionType === 'matching') {
    if (typeof answer !== 'object' || answer === null) return true;
    const record = answer as Record<string, unknown>;
    const pairs =
      typeof record.pairs === 'object' && record.pairs !== null
        ? (record.pairs as Record<string, unknown>)
        : record;
    const values = Object.values(pairs).map((value) => answerToText(value).trim());
    return values.length === 0 || values.some((value) => value.length === 0);
  }

  if (questionType === 'open_multi' && Array.isArray(answer)) {
    return answer.length === 0;
  }

  return answerToText(answer).trim().length === 0;
}

/** open_multi üçün mətni massivə çevirir: "a, b" → ["a", "b"]. */
export function splitMultiAnswer(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}
