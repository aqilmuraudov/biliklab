import { useState } from "react";
import { View } from "react-native";
import { useTheme } from "../../theme/ThemeProvider";
import { radius, space } from "../../theme/tokens";
import { Button, Card, Mascot, Txt } from "../../ui";
import { FormattedText } from "../../components/FormattedText";
import { WrongAnswerMoment } from "./WrongAnswerMoment";

export interface FeedbackPanelProps {
  isCorrect: boolean;
  /** Addım-addım həll (səhv cavabda nömrəli sətirlər kimi göstərilir). */
  solutionSteps: string[];
  /** Seçilmiş səhv variant üçün qısa izah. */
  distractorNote?: string | null;
  /** Düzgün cavabın mətni (varsa, səhv cavabda göstərilir). */
  correctAnswerText?: string | null;
  /** "Müəllimdən ipucu al" düyməsinin hərəkəti. */
  onRequestHint?: () => void;
  /** Səhv cavabda "səhvimi tap" diaqnostikasını açır. */
  onAskTusi?: () => void;
  /** Riyaziyyat sualı canlı lövhədə göstərilə bilirsə. */
  onOpenBoard?: () => void;
  /** Səhv cavab anı bağlananda çağırılır (məşqdə həll yoluna sürüşmək üçün). */
  onMomentClose?: () => void;
}

/** Cavab yoxlandıqdan sonra çıxan nəticə paneli — təzyiqsiz, izahatlı. */
export function FeedbackPanel({
  isCorrect,
  solutionSteps,
  distractorNote,
  correctAnswerText,
  onRequestHint,
  onAskTusi,
  onOpenBoard,
  onMomentClose,
}: FeedbackPanelProps) {
  const { p } = useTheme();
  // Səhv cavabda əvvəlcə iri, üzgün Tusi anı göstərilir; bağlananda həll yolu görünür.
  const [momentVisible, setMomentVisible] = useState(!isCorrect);

  return (
    <>
      <WrongAnswerMoment
        visible={momentVisible}
        correctAnswerText={correctAnswerText}
        onClose={() => {
          setMomentVisible(false);
          onMomentClose?.();
        }}
      />
      <Card
        padding="lg"
        style={{
          backgroundColor: isCorrect ? p.positiveSoft : p.negativeSoft,
          gap: space.sm,
        }}
      >
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
        >
          {isCorrect ? <Mascot mood="cheer" size={56} /> : null}
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title3">
              {isCorrect ? "Düzdür!" : "Bu dəfə alınmadı"}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              {isCorrect
                ? "Addımı düzgün seçdin."
                : "Həll yoluna bax, növbəti dəfə alınacaq."}
            </Txt>
          </View>
        </View>

        {correctAnswerText && !isCorrect ? (
          <Txt variant="callout" tone="positive">
            Düzgün cavab: {correctAnswerText}
          </Txt>
        ) : null}

        {isCorrect ? (
          solutionSteps.length > 0 ? (
            <View style={{ gap: space.xxs }}>
              <Txt variant="caption" tone="secondary">
                QISA İZAH
              </Txt>
              {solutionSteps.slice(0, 2).map((step, index) => (
                <FormattedText key={index} text={step} variant="footnote" />
              ))}
            </View>
          ) : null
        ) : (
          <View style={{ gap: space.xs }}>
            <Txt variant="caption" tone="secondary">
              HƏLL YOLU
            </Txt>
            {solutionSteps.map((step, index) => (
              <View key={index} style={{ flexDirection: "row", gap: space.sm }}>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: radius.pill,
                    backgroundColor: p.surface,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Txt variant="caption" tone="secondary" tabular>
                    {index + 1}
                  </Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <FormattedText text={step} variant="body" />
                </View>
              </View>
            ))}
          </View>
        )}

        {distractorNote ? (
          <View
            style={{
              backgroundColor: p.surface,
              borderRadius: radius.md,
              padding: space.sm,
              gap: space.xxs,
            }}
          >
            <Txt variant="caption" tone="secondary">
              SEÇDİYİN VARIANT
            </Txt>
            <FormattedText text={distractorNote} variant="footnote" />
          </View>
        ) : null}

        {onOpenBoard ? (
          <Button
            label="Lövhədə bax"
            variant="secondary"
            size="md"
            onPress={onOpenBoard}
            style={{ marginTop: space.xxs }}
          />
        ) : null}

        {onAskTusi && !isCorrect ? (
          <Button
            label="Tusi ilə səhvimi tap"
            size="md"
            onPress={onAskTusi}
            style={{ marginTop: space.xxs }}
          />
        ) : null}

        {onRequestHint ? (
          <Button
            label="Tusidən ipucu al"
            variant="secondary"
            size="md"
            onPress={onRequestHint}
            style={{ marginTop: space.xxs }}
          />
        ) : null}
      </Card>
    </>
  );
}

export default FeedbackPanel;
