import { useState } from 'react';
import { Linking, TextInput, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { AZ_PHONE_E164_REGEX } from '@biliklab/shared';
import type { ParentLinkStatus } from '@biliklab/shared';
import { ApiError, api } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Card, Txt, radius, space } from '../../ui';
import { inputStyle } from './input';

const REPORT_COPY: Record<ParentLinkStatus['reportFrequency'], string> = {
  weekly: 'Həftəlik hesabat: bazar günləri',
  every_3_days: 'Hesabat: 3 gündə bir',
  exam_only: 'Hesabat: sınaq imtahanından sonra',
};

type Step = 'idle' | 'form' | 'verify';

/**
 * Valideyn nəzarəti kartı — real `ParentLinkStatus` üzərində qurulur.
 * Bağlanmayıb → izah + qoşulma forması; təsdiq gözlənilir → sarı status; təsdiqlənib → yaşıl status.
 */
export function ParentLockCard() {
  const { p } = useTheme();
  const accessToken = useAppStore((state) => state.accessToken);
  const parentLink = useAppStore((state) => state.parentLink);
  const setParentLinkStatus = useAppStore((state) => state.setParentLinkStatus);

  const [step, setStep] = useState<Step>('idle');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [parentPin, setParentPin] = useState('');
  const [waMeLink, setWaMeLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const isLinked = parentLink.isVerified || parentLink.isLocked;
  /** Dəvət göndərilib, amma valideyn hələ təsdiqləməyib. */
  const isPending = !isLinked && parentLink.id.length > 0;
  const dotColor = isLinked ? p.positive : isPending || step === 'verify' ? p.sun : p.textTertiary;
  const statusLabel = isLinked ? 'Təsdiqlənib' : isPending || step === 'verify' ? 'Təsdiq gözlənilir' : 'Qoşulmayıb';

  const sendInvite = async () => {
    const trimmedName = parentName.trim();
    const normalizedPhone = parentPhone.replace(/\s+/g, '');

    if (trimmedName.length < 2) {
      setError('Valideynin adını yaz.');
      return;
    }
    if (!AZ_PHONE_E164_REGEX.test(normalizedPhone)) {
      setError('Nömrə +994XXXXXXXXX formatında olmalıdır.');
      return;
    }

    setBusy(true);
    setError(null);
    setNote(null);

    try {
      const response = await api.parent.init(
        {
          parentName: trimmedName,
          parentPhoneE164: normalizedPhone,
          verificationMethod: 'whatsapp_otp',
          reportFrequency: 'weekly',
          notifyInactivityDays: 3,
        },
        accessToken ?? ''
      );
      setParentLinkStatus(response.parentLink);
      setWaMeLink(response.waMeLink || null);
      setStep('verify');
      setNote('WhatsApp-a 6 rəqəmli kod göndərildi.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Kod göndərilmədi. Yenidən cəhd et.');
    } finally {
      setBusy(false);
    }
  };

  const confirmOtp = async () => {
    if (!/^\d{6}$/.test(otpCode)) {
      setError('6 rəqəmli təsdiq kodunu yaz.');
      return;
    }
    if (!/^\d{4}$/.test(parentPin)) {
      setError('Valideynin 4 rəqəmli PIN-ini yaz.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const status = await api.parent.verifyOtp({ otpCode, parentPin }, accessToken ?? '');
      setParentLinkStatus(status);
      setStep('idle');
      setNote('Valideyn nəzarəti aktivdir.');
      setOtpCode('');
      setParentPin('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Təsdiq alınmadı. Kodu yenidən yoxla.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: radius.pill,
            backgroundColor: p.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ShieldCheck size={18} color={p.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="title3">Valideyn nəzarəti</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, marginTop: 2 }}>
            <View style={{ width: 7, height: 7, borderRadius: radius.pill, backgroundColor: dotColor }} />
            <Txt variant="footnote" tone="secondary">
              {statusLabel}
            </Txt>
          </View>
        </View>
      </View>

      {isLinked ? (
        <View style={{ marginTop: space.sm, gap: space.xxs }}>
          <Txt variant="footnote" tone="secondary" tabular>
            {parentLink.parentName}, {parentLink.parentPhoneMasked}
          </Txt>
          <Txt variant="footnote" tone="tertiary">
            {REPORT_COPY[parentLink.reportFrequency]}
          </Txt>
        </View>
      ) : (
        <Txt variant="footnote" tone="secondary" style={{ marginTop: space.sm }}>
          {isPending
            ? `${parentLink.parentName} üçün təsdiq kodu göndərilib. Kod gəlməyibsə yenidən göndər və ya nömrəni dəyiş.`
            : 'Valideyn həftəlik hesabatını WhatsApp-da alsın.'}
        </Txt>
      )}

      {note ? (
        <Txt variant="footnote" tone="positive" style={{ marginTop: space.xs }}>
          {note}
        </Txt>
      ) : null}
      {error ? (
        <Txt variant="footnote" tone="negative" style={{ marginTop: space.xs }}>
          {error}
        </Txt>
      ) : null}

      {!accessToken && !isLinked ? (
        <Txt variant="footnote" tone="tertiary" style={{ marginTop: space.sm }}>
          Valideyni qoşmaq üçün əvvəlcə hesabına daxil ol.
        </Txt>
      ) : null}

      {accessToken && !isLinked && step === 'idle' ? (
        <View style={{ marginTop: space.sm }}>
          <Button
            label={isPending ? 'Təsdiq kodunu daxil et' : 'Valideyni qoş'}
            variant="secondary"
            size="md"
            fullWidth={false}
            onPress={() => {
              setError(null);
              setNote(null);
              setStep(isPending ? 'verify' : 'form');
            }}
          />
        </View>
      ) : null}

      {accessToken && !isLinked && step === 'form' ? (
        <View style={{ marginTop: space.md, gap: space.xs }}>
          <Txt variant="caption" tone="secondary">
            Valideynin adı
          </Txt>
          <TextInput
            value={parentName}
            onChangeText={setParentName}
            accessibilityLabel="Valideynin adı"
            placeholder="Ad və soyad"
            placeholderTextColor={p.textTertiary}
            autoCorrect={false}
            style={inputStyle(p)}
          />
          <Txt variant="caption" tone="secondary" style={{ marginTop: space.xxs }}>
            WhatsApp nömrəsi
          </Txt>
          <TextInput
            value={parentPhone}
            onChangeText={setParentPhone}
            accessibilityLabel="Valideynin WhatsApp nömrəsi"
            placeholder="+994501234567"
            placeholderTextColor={p.textTertiary}
            keyboardType="phone-pad"
            autoCorrect={false}
            style={inputStyle(p)}
          />
          <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.xs }}>
            <Button
              label="Kod göndər"
              variant="positive"
              size="md"
              loading={busy}
              fullWidth={false}
              onPress={() => void sendInvite()}
            />
            <Button
              label="Ləğv et"
              variant="ghost"
              size="md"
              fullWidth={false}
              onPress={() => {
                setStep('idle');
                setError(null);
              }}
            />
          </View>
        </View>
      ) : null}

      {accessToken && !isLinked && step === 'verify' ? (
        <View style={{ marginTop: space.md, gap: space.xs }}>
          {waMeLink ? (
            <Button
              label="WhatsApp-ı aç"
              variant="secondary"
              size="md"
              fullWidth={false}
              onPress={() => void Linking.openURL(waMeLink)}
            />
          ) : null}
          <Txt variant="caption" tone="secondary">
            WhatsApp kodunun 6 rəqəmi
          </Txt>
          <TextInput
            value={otpCode}
            onChangeText={setOtpCode}
            accessibilityLabel="Təsdiq kodu"
            placeholder="000000"
            placeholderTextColor={p.textTertiary}
            keyboardType="number-pad"
            maxLength={6}
            style={inputStyle(p)}
          />
          <Txt variant="caption" tone="secondary" style={{ marginTop: space.xxs }}>
            Valideynin 4 rəqəmli PIN-i
          </Txt>
          <TextInput
            value={parentPin}
            onChangeText={setParentPin}
            accessibilityLabel="Valideyn PIN-i"
            placeholder="0000"
            placeholderTextColor={p.textTertiary}
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            style={inputStyle(p)}
          />
          <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.xs }}>
            <Button
              label="Təsdiqlə"
              variant="positive"
              size="md"
              loading={busy}
              fullWidth={false}
              onPress={() => void confirmOtp()}
            />
            <Button
              label="Ləğv et"
              variant="ghost"
              size="md"
              fullWidth={false}
              onPress={() => {
                setStep('idle');
                setError(null);
                setNote(null);
              }}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}
