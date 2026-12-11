import { Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { BookOpen, Check, HelpCircle, Lightbulb, Sigma, Sparkles, X } from 'lucide-react-native';
import type { LessonCardDto } from '@biliklab/shared';
import { FormattedText } from '../../components/FormattedText';
import { useTheme } from '../../theme/ThemeProvider';
import { Card, Txt, radius, space, typeScale, withAlpha } from '../../ui';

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
  const isFormula = card.cardType === 'formula';
  const isExample = card.cardType === 'example';

  const paragraphs = card.bodyMarkdown
    .replace(/\\n(?!(?:eq|e|otin|abla)\b)/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    // Məzmunun sonunda qalan tək nöqtə kimi sətirlər vizual səs-küydür.
    .filter((line) => !/^[.,;:!?]+$/.test(line));

  const formulas =
    card.latexFormulas.length > 0 ? (
      <View style={{ gap: space.sm }}>
        {card.latexFormulas.map((formula) => (
          <FormattedText
            key={formula}
            text={formula}
            style={[typeScale.title3, { color: p.accent, textAlign: 'center' }]}
          />
        ))}
      </View>
    ) : null;

  const TypeIcon = CARD_TYPE_ICON[card.cardType];
  let plainIndex = 0;

  const textBlock = (
    <View style={{ gap: space.sm }}>
      {paragraphs.map((line, index) => {
        const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <View
              key={`${card.id}-${index}`}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: radius.pill,
                  backgroundColor: p.accent,
                  marginTop: 9,
                }}
              />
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
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: radius.pill,
                  backgroundColor: withAlpha(p.accent, 0.14),
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 0,
                }}
              >
                <Txt variant="caption" tone="accent" tabular>
                  {numberedMatch[1].replace('.', '')}
                </Txt>
              </View>
              <FormattedText
                text={numberedMatch[2]}
                boldColor={p.text}
                style={[typeScale.body, { color: p.textSecondary, flex: 1 }]}
              />
            </View>
          );
        }

        // İlk abzas mövzunun əsas fikridir — daha tünd göstərilir.
        const isLead = plainIndex === 0 && !isFormula;
        plainIndex += 1;

        return (
          <FormattedText
            key={`${card.id}-${index}`}
            text={line}
            boldColor={p.text}
            style={[typeScale.body, { color: isLead ? p.text : p.textSecondary }]}
          />
        );
      })}
    </View>
  );

  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.xs }}>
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

      {isFormula ? (
        <View
          style={{
            backgroundColor: p.card,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: withAlpha(p.accent, 0.2),
            paddingVertical: space.lg,
            paddingHorizontal: space.md,
            gap: space.md,
            alignItems: 'center',
          }}
        >
          {formulas}
          {textBlock}
        </View>
      ) : isExample ? (
        <Card tone="filled" padding="lg">
          <View style={{ gap: space.sm }}>{textBlock}</View>
        </Card>
      ) : (
        <>
          {textBlock}
          {formulas ? (
            <View
              style={{
                backgroundColor: p.card,
                borderRadius: radius.lg,
                paddingVertical: space.lg,
                paddingHorizontal: space.md,
              }}
            >
              {formulas}
            </View>
          ) : null}
        </>
      )}

      {checkpoint ? (
        <View style={{ gap: space.sm, marginTop: space.xs }}>
          <FormattedText
            text={checkpoint.prompt}
            boldColor={p.text}
            style={[typeScale.callout, { color: p.text }]}
          />

          <View style={{ gap: space.xs }}>
            {checkpoint.options.map((option) => {
              const chosen = choice === option.key;
              const showCorrect = answered && option.key === checkpoint.correctKey;
              const showWrong = answered && chosen && !showCorrect;

              const borderColor = showCorrect
                ? p.positive
                : showWrong
                  ? p.negative
                  : chosen
                    ? p.accent
                    : p.hairline;
              const badgeBg = showCorrect
                ? p.positive
                : showWrong
                  ? p.negative
                  : chosen
                    ? p.accent
                    : p.control;

              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${option.key} cavabı`}
                  accessibilityState={{ selected: chosen, disabled: answered }}
                  disabled={answered}
                  onPress={() => onChoose(option.key)}
                  style={({ pressed }) => ({
                    minHeight: 56,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.sm,
                    paddingHorizontal: space.sm,
                    paddingVertical: space.sm,
                    borderRadius: radius.md,
                    borderWidth: 1.5,
                    borderColor,
                    backgroundColor: showCorrect
                      ? p.positiveSoft
                      : showWrong
                        ? p.negativeSoft
                        : pressed
                          ? p.cardPressed
                          : p.surface,
                    transform: [{ scale: pressed ? 0.99 : 1 }],
                  })}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: radius.pill,
                      backgroundColor: badgeBg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Txt variant="caption" tone={chosen || showCorrect ? 'onAccent' : 'secondary'}>
                      {option.key.toLocaleUpperCase('az')}
                    </Txt>
                  </View>
                  <View style={{ flex: 1 }}>
                    <FormattedText text={option.text} style={[typeScale.body, { color: p.text }]} />
                  </View>
                  {showCorrect ? <Check size={18} color={p.positive} /> : null}
                  {showWrong ? <X size={18} color={p.negative} /> : null}
                </Pressable>
              );
            })}
          </View>

          {answered ? (
            <View
              style={{
                backgroundColor: isCorrect ? p.positiveSoft : p.negativeSoft,
                borderRadius: radius.md,
                padding: space.sm,
                gap: space.xxs,
              }}
            >
              <Txt variant="callout" tone={isCorrect ? 'positive' : 'negative'}>
                {isCorrect ? 'Düzgün cavab' : 'Bu dəfə alınmadı'}
              </Txt>
              <FormattedText
                text={checkpoint.explanationAz}
                boldColor={p.text}
                style={[typeScale.footnote, { color: p.textSecondary }]}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
