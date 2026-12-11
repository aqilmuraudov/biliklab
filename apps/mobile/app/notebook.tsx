import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, CircleAlert, CircleCheck, Images, NotebookPen, RotateCcw, XCircle } from 'lucide-react-native';
import type { NotebookScanDto } from '@biliklab/shared';
import { ApiError, api } from '../src/lib/api';
import { tapFeedback } from '../src/lib/haptics';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius, space } from '../src/theme/tokens';
import { Button, Card, IconTile, Mascot, Screen, SectionHeader, Txt } from '../src/ui';

type Stage = 'idle' | 'scanning' | 'result';

interface PickedImage {
  uri: string;
  base64: string;
  mimeType: string;
}

/**
 * Dəftər skanı: şagird əlyazma həllini şəklə çəkir, server sətirləri oxuyur və
 * ilk səhvin yerini göstərir. Nəticə addım-addım göstərilir, uydurma yoxdur.
 */
export default function NotebookScreen() {
  const router = useRouter();
  const { p } = useTheme();
  const accessToken = useAppStore((state) => state.accessToken);

  const [image, setImage] = useState<PickedImage | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [result, setResult] = useState<NotebookScanDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = useCallback(
    async (source: 'camera' | 'library') => {
      setError(null);
      try {
        const permission =
          source === 'camera'
            ? await ImagePicker.requestCameraPermissionsAsync()
            : await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          setError(
            source === 'camera'
              ? 'Kameraya icazə verilmədi. Telefon ayarlarından icazəni aç.'
              : 'Qalereyaya icazə verilmədi. Telefon ayarlarından icazəni aç.'
          );
          return;
        }

        const picked =
          source === 'camera'
            ? await ImagePicker.launchCameraAsync({
                base64: true,
                quality: 0.7,
                allowsEditing: false,
              })
            : await ImagePicker.launchImageLibraryAsync({
                base64: true,
                quality: 0.7,
                allowsMultipleSelection: false,
              });

        if (picked.canceled || picked.assets.length === 0) return;

        const asset = picked.assets[0];
        if (!asset.base64) {
          setError('Şəkil oxunmadı. Bir də çəkməyə çalış.');
          return;
        }

        setImage({
          uri: asset.uri,
          base64: asset.base64,
          mimeType: asset.mimeType ?? 'image/jpeg',
        });
        setResult(null);
        setStage('idle');
        tapFeedback('select');
      } catch {
        setError('Şəkil seçilə bilmədi. Bir də yoxla.');
      }
    },
    []
  );

  const scan = async () => {
    if (!image || !accessToken) return;
    setStage('scanning');
    setError(null);
    try {
      const scanned = await api.ai.scanNotebook(
        { imageBase64: image.base64, mimeType: image.mimeType },
        accessToken
      );
      setResult(scanned);
      setStage('result');
      tapFeedback(scanned.firstErrorIndex === null ? 'success' : 'error');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Skan alınmadı. İşıqlı yerdə, səhifəni tam çərçivəyə alaraq bir də çək.'
      );
      setStage('idle');
    }
  };

  const clear = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setStage('idle');
  };

  if (!accessToken) {
    return (
      <Screen title="Dəftərim">
        <Card padding="lg" style={{ gap: space.xs }}>
          <Txt variant="callout">Hesabına daxil ol</Txt>
          <Txt variant="footnote" tone="secondary">
            Dəftər skanı və nəticələr hesabında saxlanılır.
          </Txt>
          <Button label="Daxil ol" onPress={() => router.push(ROUTES.login)} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title="Dəftərim">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingBottom: space.xxl }}>
        {!image ? (
          <Card padding="lg" style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Mascot mood="think" size={64} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="title3">Həllini şəklə çək</Txt>
                <Txt variant="footnote" tone="secondary">
                  Tusi sətirləri oxuyur və ilk səhvin hansı addımda olduğunu göstərir.
                </Txt>
              </View>
            </View>
            <View style={{ gap: space.xxs }}>
              <Txt variant="caption" tone="secondary">
                YAXŞI NƏTİCƏ ÜÇÜN
              </Txt>
              <Txt variant="footnote" tone="secondary">
                İşıqlı yerdə çək, səhifə tam görünsün, yazı aydın olsun.
              </Txt>
            </View>
          </Card>
        ) : (
          <Card padding={0} style={{ overflow: 'hidden' }}>
            <Image
              source={{ uri: image.uri }}
              style={{ width: '100%', height: 220, backgroundColor: p.control }}
              resizeMode="cover"
              accessibilityLabel="Seçilmiş dəftər şəkli"
            />
            <View style={{ flexDirection: 'row', gap: space.xs, padding: space.md }}>
              <Button label="Kamera" variant="secondary" size="md" onPress={() => void pick('camera')} />
              <Button label="Qalereya" variant="secondary" size="md" onPress={() => void pick('library')} />
            </View>
          </Card>
        )}

        {error ? (
          <Card tone="surface" padding="md">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={CircleAlert} color={p.negative} size={36} />
              <Txt variant="footnote" style={{ flex: 1 }}>
                {error}
              </Txt>
            </View>
          </Card>
        ) : null}

        {!image ? (
          <View style={{ gap: space.xs }}>
            <Button
              label="Kamera ilə çək"
              icon={<Camera size={18} color={p.textOnAccent} />}
              onPress={() => void pick('camera')}
            />
            <Button
              label="Qalereyadan seç"
              variant="secondary"
              icon={<Images size={18} color={p.text} />}
              onPress={() => void pick('library')}
            />
          </View>
        ) : null}

        {image && stage !== 'result' ? (
          <Button
            label={stage === 'scanning' ? 'Sətirlər oxunur' : 'Yoxla'}
            loading={stage === 'scanning'}
            onPress={() => void scan()}
          />
        ) : null}

        {stage === 'scanning' ? (
          <Card padding="lg" style={{ alignItems: 'center', gap: space.sm }}>
            <ActivityIndicator color={p.accent} />
            <Txt variant="footnote" tone="secondary">
              Əlyazma oxunur, addımlar yoxlanılır…
            </Txt>
          </Card>
        ) : null}

        {stage === 'result' && result ? (
          <>
            <Card
              tone="surface"
              padding="lg"
              style={{
                gap: space.xs,
                backgroundColor: result.firstErrorIndex === null ? p.positiveSoft : p.negativeSoft,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <IconTile
                  icon={result.firstErrorIndex === null ? CircleCheck : XCircle}
                  color={result.firstErrorIndex === null ? p.positive : p.negative}
                  size={40}
                />
                <View style={{ flex: 1 }}>
                  <Txt variant="title3">
                    {result.firstErrorIndex === null
                      ? 'Addımlar düzgündür'
                      : `İlk səhv ${result.firstErrorIndex}-ci sətirdə`}
                  </Txt>
                  <Txt variant="caption" tone="secondary">
                    {result.confidence === 'high'
                      ? 'Oxunuş aydın idi'
                      : 'Oxunuş qismən aydın idi, sətirləri yoxla'}
                  </Txt>
                </View>
              </View>
              <Txt variant="footnote">{result.guidance}</Txt>
            </Card>

            <SectionHeader title="Addımlar" />
            <View style={{ gap: space.xs }}>
              {result.steps.map((step) => {
                const isError = step.status === 'first_error';
                const isUnclear = step.status === 'unclear';
                return (
                  <Card
                    key={step.index}
                    tone="surface"
                    padding="md"
                    style={{
                      gap: space.xxs,
                      borderWidth: isError ? 1 : 0,
                      borderColor: p.negative,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: radius.pill,
                          backgroundColor: isError ? p.negativeSoft : p.control,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Txt variant="caption" tone={isError ? 'negative' : 'secondary'} tabular>
                          {step.index}
                        </Txt>
                      </View>
                      <Txt variant="body" style={{ flex: 1 }}>
                        {step.text}
                      </Txt>
                    </View>
                    {step.note ? (
                      <Txt variant="footnote" tone={isError ? 'negative' : 'secondary'}>
                        {step.note}
                      </Txt>
                    ) : isUnclear ? (
                      <Txt variant="footnote" tone="secondary">
                        Bu sətir tam oxunmadı.
                      </Txt>
                    ) : null}
                  </Card>
                );
              })}
            </View>

            <View style={{ gap: space.xs, marginTop: space.sm }}>
              <Button
                label="Yenidən çək"
                variant="secondary"
                icon={<RotateCcw size={18} color={p.text} />}
                onPress={clear}
              />
              <Button
                label="Həllini yazılı işlə"
                variant="ghost"
                icon={<NotebookPen size={18} color={p.accent} />}
                onPress={() => router.push(ROUTES.practice)}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
