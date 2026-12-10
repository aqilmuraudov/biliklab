import { Platform, View } from 'react-native';
import type { QuestionOption, QuestionType } from '@biliklab/shared';
import { space } from '../../theme/tokens';
import { Txt } from '../../ui';
import { TextField } from '../forms/TextField';
import { answerToText } from './answer';

export interface OpenAnswerInputProps {
  questionType: QuestionType;
  /** matching üçün sol tərəf maddələri. */
  options: QuestionOption[] | null;
  /** Kanonik cavab (mətn, massiv və ya { pairs }). */
  answer: unknown;
  onChangeAnswer: (answer: unknown) => void;
  disabled?: boolean;
}

function asPairs(answer: unknown): Record<string, string> {
  if (typeof answer !== 'object' || answer === null) return {};
  const record = answer as Record<string, unknown>;
  const source =
    typeof record.pairs === 'object' && record.pairs !== null
      ? (record.pairs as Record<string, unknown>)
      : record;
  const pairs: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    pairs[key] = answerToText(value);
  }
  return pairs;
}

/**
 * Açıq tipli suallar üçün cavab sahəsi:
 *  - open_numeric / open_structured: bir mətn sahəsi
 *  - open_multi: vergüllə ayrılmış siyahı
 *  - matching: hər sol maddə üçün uyğunluq sahəsi
 */
export function OpenAnswerInput({
  questionType,
  options,
  answer,
  onChangeAnswer,
  disabled = false,
}: OpenAnswerInputProps) {
  if (questionType === 'matching') {
    const pairs = asPairs(answer);
    const leftItems = options ?? [];

    return (
      <View style={{ gap: space.md }}>
        <Txt variant="footnote" tone="secondary">
          Hər maddənin qarşısına uyğun cavabı yaz.
        </Txt>
        {leftItems.map((item) => (
          <View key={item.key} style={{ gap: space.xs }}>
            <Txt variant="callout">{item.text}</Txt>
            <TextField
              value={pairs[item.key] ?? ''}
              onChangeText={(text) => onChangeAnswer({ pairs: { ...pairs, [item.key]: text } })}
              placeholder="Uyğun cavab"
              editable={!disabled}
              accessibilityLabel={`${item.text} üçün uyğun cavab`}
            />
          </View>
        ))}
      </View>
    );
  }

  const textValue = Array.isArray(answer) ? answer.join(', ') : answerToText(answer);

  return (
    <TextField
      value={textValue}
      onChangeText={onChangeAnswer}
      placeholder={
        questionType === 'open_numeric'
          ? 'Cavabı rəqəmlə yaz'
          : questionType === 'open_multi'
            ? 'Cavabları vergüllə ayır'
            : 'Cavabını yaz'
      }
      keyboardType={questionType === 'open_numeric' ? (Platform.OS === 'android' ? 'numeric' : 'numbers-and-punctuation') : 'default'}
      multiline={questionType === 'open_structured'}
      editable={!disabled}
      accessibilityLabel="Cavab"
    />
  );
}

export default OpenAnswerInput;
