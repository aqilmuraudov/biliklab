import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { useRouter } from 'expo-router';
import { CircleAlert, Mic, RotateCcw, Square, Volume2 } from 'lucide-react-native';
import type { SpeakingFeedbackDto, SpeakingScenarioDto } from '@biliklab/shared';
import { ApiError, api } from '../src/lib/api';
import { tapFeedback } from '../src/lib/haptics';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius, space } from '../src/theme/tokens';
import { Button, Card, IconTile, Mascot, Screen, SectionHeader, Txt } from '../src/ui';

type Phase = 'loading' | 'ready' | 'recording' | 'analyzing' | 'result' | 'error';

/**
 * 60 saniyəlik İngilis dili danışıq məşqi: ssenari, səs yazısı, transkript və
 * ən çoxu üç konkret düzəliş. Şagird həmin cümlələri təkrar deyə bilir.
 */
export default function SpeakingScreen() {
  const router = useRouter();
  const { p } = useTheme();
  const accessToken = useAppStore((state) => state.accessToken);

  const [scenario, setScenario] = useState<SpeakingScenarioDto | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [feedback, setFeedback] = useState<SpeakingFeedbackDto | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [offset, setOffset] = useState(0);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const stoppingRef = useRef(false);

  const loadScenario = useCallback(async (nextOffset = 0) => {
    if (!accessToken) return;
    setPhase('loading');
    setErrorText(null);
    try {
      const next = await api.ai.speakingScenario(accessToken, nextOffset);
      setScenario(next);
      setSecondsLeft(next.seconds);
      setPhase('ready');
    } catch (error) {
      setErrorText(
        error instanceof ApiError ? error.message : 'Mövzu yüklənmədi. Bağlantını yoxla.'
      );
      setPhase('error');
    }
  }, [accessToken]);

  useEffect(() => {
    void loadScenario(0);
  }, [loadScenario]);

  const stopRecording = useCallback(async () => {
    if (!recordingRef.current || stoppingRef.current) return;
    stoppingRef.current = true;
    setPhase('analyzing');

    try {
      const recording = recordingRef.current;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      recordingRef.current = null;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      if (!uri) {
        setErrorText('Səs yazısı saxlanmadı. Bir də danış.');
        setPhase('ready');
        return;
      }

      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const result = await api.ai.speakingAnswer(
        {
          scenarioId: scenario?.id ?? 'weekend-plan',
          audioBase64: base64,
          mimeType: 'audio/m4a',
        },
        accessToken ?? ''
      );
      setFeedback(result);
      setPhase('result');
      tapFeedback('success');
    } catch (error) {
      setErrorText(
        error instanceof ApiError ? error.message : 'Səs yoxlanmadı. Bir də danış.'
      );
      setPhase('ready');
    } finally {
      stoppingRef.current = false;
    }
  }, [accessToken, scenario?.id]);

  // Geri sayım; 0-a çatanda yazı avtomatik dayanır.
  useEffect(() => {
    if (phase !== 'recording') return;
    if (secondsLeft <= 0) {
      void stopRecording();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, secondsLeft, stopRecording]);

  const startRecording = async () => {
    if (!accessToken) return;
    setErrorText(null);
    setFeedback(null);
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        setErrorText('Mikrofona icazə verilmədi. Telefon ayarlarından icazəni aç.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setSecondsLeft(scenario?.seconds ?? 60);
      setPhase('recording');
      tapFeedback('select');
    } catch {
      setErrorText('Yazı başlamadı. Mikrofonu yoxla və bir də cəhd et.');
    }
  };

  const reset = () => {
    setFeedback(null);
    setErrorText(null);
    setSecondsLeft(scenario?.seconds ?? 60);
    setPhase('ready');
  };

  if (!accessToken) {
    return (
      <Screen title="Danışıq">
        <Card padding="lg" style={{ gap: space.xs }}>
          <Txt variant="callout">Hesabına daxil ol</Txt>
          <Txt variant="footnote" tone="secondary">
            Danışıq nəticələri hesabında saxlanılır.
          </Txt>
          <Button label="Daxil ol" onPress={() => router.push(ROUTES.login)} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title="60 saniyə danış">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: space.md, paddingBottom: space.xxl }}
      >
        {phase === 'loading' ? (
          <Card padding="lg" style={{ alignItems: 'center', gap: space.sm }}>
            <ActivityIndicator color={p.accent} />
            <Txt variant="footnote" tone="secondary">
              Bugünkü mövzu hazırlanır…
            </Txt>
          </Card>
        ) : null}

        {scenario ? (
          <Card padding="lg" style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Mascot mood={phase === 'recording' ? 'cheer' : 'happy'} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="title3">{scenario.titleAz}</Txt>
                <Txt variant="footnote" tone="secondary">
                  {scenario.scenarioAz}
                </Txt>
              </View>
            </View>

            <View
              style={{
                backgroundColor: p.control,
                borderRadius: radius.md,
                padding: space.md,
                gap: space.xxs,
              }}
            >
              <Txt variant="caption" tone="secondary">
                İNGİLİS DİLİNDƏ
              </Txt>
              <Txt variant="body">{scenario.promptEn}</Txt>
            </View>

            <View style={{ gap: space.xxs }}>
              <Txt variant="caption" tone="secondary">
                BAŞLAMAQ ÜÇÜN
              </Txt>
              {scenario.starters.map((starter) => (
                <Txt key={starter} variant="footnote" tone="secondary">
                  {starter}
                </Txt>
              ))}
            </View>
          </Card>
        ) : null}

        {phase === 'recording' ? (
          <Card tone="surface" padding="lg" style={{ alignItems: 'center', gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Mic size={18} color={p.negative} />
              <Txt variant="callout">Yazılır</Txt>
            </View>
            <Txt variant="display" tabular>
              {secondsLeft}
            </Txt>
            <Txt variant="footnote" tone="secondary" align="center">
              Aydın danış. Dayananda Tusi cümlələri yoxlayacaq.
            </Txt>
          </Card>
        ) : null}

        {phase === 'analyzing' ? (
          <Card padding="lg" style={{ alignItems: 'center', gap: space.sm }}>
            <Mascot mood="think" size={72} />
            <Txt variant="footnote" tone="secondary">
              Səsin yazıya çevrilir və cümlələr yoxlanılır…
            </Txt>
          </Card>
        ) : null}

        {errorText ? (
          <Card tone="surface" padding="md">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={CircleAlert} color={p.negative} size={36} />
              <Txt variant="footnote" style={{ flex: 1 }}>
                {errorText}
              </Txt>
            </View>
          </Card>
        ) : null}

        {phase === 'ready' ? (
          <Button
            label="Danışmağa başla"
            icon={<Mic size={18} color={p.textOnAccent} />}
            onPress={() => void startRecording()}
          />
        ) : null}

        {phase === 'recording' ? (
          <Button
            label="Dayandır və yoxla"
            variant="secondary"
            icon={<Square size={18} color={p.text} />}
            onPress={() => void stopRecording()}
          />
        ) : null}

        {phase === 'result' && feedback ? (
          <>
            <Card padding="lg" style={{ gap: space.xs }}>
              <Txt variant="caption" tone="secondary">
                SƏN BELƏ DEDİN
              </Txt>
              <Txt variant="body">{feedback.transcript}</Txt>
              <Txt variant="caption" tone="tertiary" tabular>
                {feedback.words} söz
              </Txt>
            </Card>

            {feedback.corrections.length > 0 ? (
              <>
                <SectionHeader title="Düzəlişlər" />
                <Txt variant="footnote" tone="secondary">
                  {feedback.praiseAz}
                </Txt>
                <View style={{ gap: space.xs }}>
                  {feedback.corrections.map((correction, index) => (
                    <Card key={`${correction.before}-${index}`} tone="surface" padding="md" style={{ gap: space.xxs }}>
                      <Txt variant="footnote" tone="negative">
                        {correction.before}
                      </Txt>
                      <Txt variant="body" tone="positive">
                        {correction.after}
                      </Txt>
                      {correction.noteAz ? (
                        <Txt variant="footnote" tone="secondary">
                          {correction.noteAz}
                        </Txt>
                      ) : null}
                    </Card>
                  ))}
                </View>
              </>
            ) : (
              <Card tone="surface" padding="md">
                <Txt variant="footnote">{feedback.praiseAz}</Txt>
              </Card>
            )}

            {feedback.modelAnswer ? (
              <Card padding="lg" style={{ gap: space.xxs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  <Volume2 size={16} color={p.textSecondary} />
                  <Txt variant="caption" tone="secondary">
                    NÜMUNƏ CAVAB
                  </Txt>
                </View>
                <Txt variant="body">{feedback.modelAnswer}</Txt>
              </Card>
            ) : null}

            <View style={{ gap: space.xs }}>
              <Button
                label="Yenidən danış"
                icon={<RotateCcw size={18} color={p.textOnAccent} />}
                onPress={reset}
              />
              <Button
                label="Başqa mövzu"
                variant="ghost"
                onPress={() => {
                  const nextOffset = offset + 1;
                  setOffset(nextOffset);
                  reset();
                  void loadScenario(nextOffset);
                }}
              />
            </View>
          </>
        ) : null}

        {phase === 'error' ? (
          <Button label="Yenidən yüklə" onPress={() => void loadScenario(offset)} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
