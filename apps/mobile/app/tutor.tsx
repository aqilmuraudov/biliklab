import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertCircle, MessageCircle, Send, Sparkles, X } from 'lucide-react-native';
import { AI_DAILY_QUOTA } from '@biliklab/shared';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { ActionCard, Button, Card, EmptyState, IconButton, IconTile, Mascot, Txt, space } from '../src/ui';
import { TextField } from '../src/features/forms/TextField';
import { MessageBubble } from '../src/features/tutor/MessageBubble';
import { useTutorChat } from '../src/features/tutor/useTutorChat';

/** Müəllimlə söhbət — tam ekran, real `/ai/tutor` və `/ai/history` API-si ilə. */
export default function TutorScreen() {
  const { p } = useTheme();
  const router = useRouter();
  const accessToken = useAppStore((state) => state.accessToken);

  const {
    messages,
    quota,
    suggestions,
    weakTopics,
    mascotMood,
    loadingHistory,
    sending,
    exhausted,
    error,
    send,
  } = useTutorChat(accessToken);
  const [draft, setDraft] = useState('');
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  }, []);

  const remaining = quota ? Math.max(0, quota.textLimit - quota.textUsed) : null;
  const proLimit = AI_DAILY_QUOTA.pro.text;

  const submit = async (text: string) => {
    const prompt = text.trim();
    if (prompt.length < 2 || sending) return;
    setDraft('');
    setLastPrompt(prompt);
    await send(prompt);
    scrollToEnd();
  };

  if (!accessToken) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        <View style={{ flexDirection: 'row', paddingHorizontal: space.screen, paddingTop: space.xs }}>
          <IconButton
            icon={<X size={18} color={p.textSecondary} />}
            onPress={() => router.back()}
            accessibilityLabel="Bağla"
          />
        </View>
        <EmptyState
          title="Tusi hesabla işləyir"
          body="Söhbətə davam etmək üçün əvvəlcə hesabına daxil ol."
          actionLabel="Daxil ol"
          onAction={() => router.push(ROUTES.login)}
          mood="happy"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingHorizontal: space.screen,
            paddingTop: space.xs,
            paddingBottom: space.sm,
          }}
        >
          <IconButton
            icon={<X size={18} color={p.textSecondary} />}
            onPress={() => router.back()}
            accessibilityLabel="Bağla"
          />
          <Mascot mood={mascotMood} size={38} />
          <View style={{ flex: 1 }}>
            <Txt variant="title3" accessibilityRole="header">
              Tusi
            </Txt>
            <Txt variant="footnote" tone="secondary">
              {exhausted
                ? 'Bu gün ipucu limiti bitdi'
                : remaining === null
                  ? 'İpucu sayı yüklənir…'
                  : `Bu gün ${remaining} ipucu qalıb`}
            </Txt>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: space.screen,
            paddingBottom: space.lg,
            gap: space.sm,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToEnd}
        >
          {loadingHistory ? (
            <View style={{ alignItems: 'center', paddingVertical: space.xxl }}>
              <ActivityIndicator color={p.accent} />
            </View>
          ) : messages.length === 0 ? (
            <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
              <Mascot mood={mascotMood} size={112} />
              <Txt variant="title3" align="center">
                Nəyi izah edim?
              </Txt>
              <Txt variant="footnote" tone="secondary" align="center" style={{ maxWidth: 280 }}>
                {weakTopics.length > 0
                  ? 'Sənin planını və zəif mövzularını bilirəm. İstənilən sualı yaz.'
                  : 'Suallarını yaz. Tusi cavabı hazır vermir, addım-addım yol göstərir.'}
              </Txt>
              <View style={{ alignSelf: 'stretch', gap: space.xs, marginTop: space.xs }}>
                {suggestions.map((suggestion) => (
                  <ActionCard
                    key={suggestion}
                    icon={MessageCircle}
                    color={p.accent}
                    title={suggestion}
                    onPress={() => void submit(suggestion)}
                  />
                ))}
              </View>
            </View>
          ) : (
            messages.map((message) => <MessageBubble key={message.id} message={message} />)
          )}

          {sending ? (
            <Card tone="filled" padding="sm" style={{ alignSelf: 'flex-start' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <ActivityIndicator size="small" color={p.accent} />
                <Txt variant="footnote" tone="secondary">
                  Tusi düşünür…
                </Txt>
              </View>
            </Card>
          ) : null}

          {exhausted ? (
            <Card tone="surface">
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
                <IconTile icon={Sparkles} color={p.sun} size={38} />
                <View style={{ flex: 1, gap: space.xxs }}>
                  <Txt variant="callout">Bu gün ipucu limiti bitdi</Txt>
                  <Txt variant="footnote" tone="secondary">
                    Sabah yenidən açılır. Pro abunəsində gündə {proLimit} ipucu olur.
                  </Txt>
                </View>
              </View>
            </Card>
          ) : null}

          {error ? (
            <Card tone="surface" style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <IconTile icon={AlertCircle} color={p.negative} size={36} />
                <View style={{ flex: 1 }}>
                  <Txt variant="footnote" tone="negative">
                    {error}
                  </Txt>
                </View>
              </View>
              {lastPrompt ? (
                <Button
                  label="Yenidən cəhd et"
                  variant="secondary"
                  size="md"
                  fullWidth={false}
                  onPress={() => void submit(lastPrompt)}
                  loading={sending}
                />
              ) : null}
            </Card>
          ) : null}
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: space.xs,
            paddingHorizontal: space.screen,
            paddingTop: space.sm,
            paddingBottom: space.md,
          }}
        >
          <View style={{ flex: 1 }}>
            <TextField
              value={draft}
              onChangeText={setDraft}
              placeholder="Sualını yaz…"
              multiline
              maxLength={500}
              editable={!exhausted && !sending}
              accessibilityLabel="Tusiyə sual"
              onSubmitEditing={() => void submit(draft)}
              returnKeyType="send"
            />
          </View>
          <IconButton
            icon={<Send size={18} color={p.accent} />}
            onPress={() => void submit(draft)}
            accessibilityLabel="Göndər"
            tone="accent"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
