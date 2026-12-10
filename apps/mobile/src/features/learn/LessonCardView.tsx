import { Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { BookOpen, Check, HelpCircle, Lightbulb, Sigma, Sparkles, X } from 'lucide-react-native';
import type { LessonCardDto } from '@biliklab/shared';
import { FormattedText } from '../../components/FormattedText';
import { useTheme } from '../../theme/ThemeProvider';
import { Card, Txt, radius, space, typeScale } from '../../ui';

const CARD_TYPE_LABEL: Record<LessonCardDto['cardType'], string> = {
  concept: 'Konsept',
  formula: 'Düstur',
  example: 'Nümunə',
  tip: 'Taktika',
  checkpoint: 'Yoxlama',
};

const CARD_TYPE_ICON: Record<LessonCardDto['cardType'], LucideIcon> = {
  concept: BookOpen,
  formula: Sigma,
  example: Lightbulb,
  tip: Sparkles,
  checkpoint: HelpCircle,
};

export interface LessonCardViewProps {
  card: LessonCardDto;
  /** Bu kart üzrə seçilmiş cavab (yoxdursa `null`). */
  choice: string | null;
  onChoose: (key: string) => void;
}

/** Bir dərs kartı: başlıq, izah, düsturlar və cavablandırıla bilən yoxlama sualı. */
export function LessonCardView({ card, choice, onChoose }: LessonCardViewProps) {
  const { p } = useTheme();
  const checkpoint = card.checkpoint;
  const answered = choice !== null;
  const isCorrect = checkpoint !== null && choice === checkpoint.correctKey;
  const isBlockCard = card.cardType === 'formula' || card.cardType === 'example';

  const paragraphs = card.bodyMarkdown
    .replace(/\\n(?!(?:eq|e|otin|abla)\b)/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const formulas =
    card.latexFormulas.length > 0 ? (
      <View style={{ gap: space.xs }}>
        {card.latexFormulas.map((formula) => (
          <FormattedText
            key={formula}
            text={formula}
            style={[typeScale.title3, { color: isBlockCard ? p.text : p.accent }]}
          />
        ))}
      </View>
    ) : null;

  const TypeIcon = CARD_TYPE_ICON[card.cardType];

  const textBlock = (
    <View style={{ gap: space.xs }}>
      {paragraphs.map((line, index) => {
        const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <View
              key={`${card.id}-${index}`}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xs }}
            >
              <Txt variant="body" tone="accent">
                •
              </Txt>
              <FormattedText
                text={bulletMatch[1]}
                boldColor={p.text}
                style={[typeScale.body, { color: p.textSecondary, flex: 1 }]}
              />
            </View>
          );
        }

        const numberedMatch = line.match(/^\s*(\d+\.)\s+(.*)$/);
        if (numberedMatch) {
          return (
            <View
              key={`${card.id}-${index}`}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xs }}
            >
              <Txt variant="body" tone="accent" tabular>
                {numberedMatch[1]}
              </Txt>
              <FormattedText
                text={numberedMatch[2]}
                boldColor={p.text}
                style={[typeScale.body, { color: p.textSecondary, flex: 1 }]}
              />
            </View>
          );
        }

        return (
          <FormattedText
            key={`${card.id}-${index}`}
            text={line}
            boldColor={p.text}
            style={[typeScale.body, { color: p.textSecondary }]}
          />
        );
      })}
    </View>
  );

  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.sm }}>
        <View
          style={{
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.xxs,
            backgroundColor: p.accentSoft,
            borderRadius: radius.pill,
            paddingHorizontal: space.sm,
            paddingVertical: space.xxs,
          }}
        >
          <TypeIcon size={14} color={p.accent} />
          <Txt variant="caption" tone="accent">
            {CARD_TYPE_LABEL[card.cardType]}
          </Txt>
        </View>
        <Txt variant="title2">{card.titleAz}</Txt>
      </View>

      {isBlockCard ? (
        <Card tone="filled">
          <View style={{ gap: space.sm }}>
            {textBlock}
            {formulas}
          </View>
        </Card>
      ) : (
        <>
          {textBlock}
          {formulas ? <Card tone="filled">{formulas}</Card> : null}
        </>
      )}

      {checkpoint ? (
        <View style={{ gap: space.xs, marginTop: space.xs }}>
          <FormattedText text={checkpoint.prompt} boldColor={p.text} style={[typeScale.callout, { color: p.text }]} />

          {checkpoint.options.map((option) => {
            const chosen = choice === option.key;
            const showCorrect = answered && option.key === checkpoint.correctKey;
            const showWrong = answered && chosen && !showCorrect;

            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityLabel={`${option.key} cavabı`}
                accessibilityState={{ selected: chosen, disabled: answered }}
                disabled={answered}
                onPress={() => onChoose(option.key)}
                style={{
                  minHeight: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.sm,
                  paddingHorizontal: space.md,
                  paddingVertical: space.sm,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: showCorrect ? p.positive : showWrong ? p.negative : p.hairline,
                  backgroundColor: showCorrect ? p.positiveSoft : showWrong ? p.negativeSoft : p.surface,
                }}
              >
                <Txt variant="footnote" tone="secondary">
                  {option.key})
                </Txt>
                <View style={{ flex: 1 }}>
                  <FormattedText text={option.text} style={[typeScale.body, { color: p.text }]} />
                </View>
                {showCorrect ? <Check size={18} color={p.positive} /> : null}
                {showWrong ? <X size={18} color={p.negative} /> : null}
              </Pressable>
            );
          })}

          {answered ? (
            <View style={{ gap: space.xxs, marginTop: space.xxs }}>
              <Txt variant="footnote" tone={isCorrect ? 'positive' : 'negative'}>
                {isCorrect ? 'Düzgün cavab' : 'Bu dəfə alınmadı, izaha bax'}
              </Txt>
              <FormattedText
                text={checkpoint.explanationAz}
                style={[typeScale.footnote, { color: p.textSecondary }]}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
