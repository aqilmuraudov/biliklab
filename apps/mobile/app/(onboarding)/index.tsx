import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Circle, ShieldCheck } from 'lucide-react-native';
import { AZ_PHONE_E164_REGEX, DEFAULT_DAILY_GOAL_MINUTES, EXAM_GROUPS } from '@biliklab/shared';
import type { ExamGroup, Gender, Grade, RegisterInput } from '@biliklab/shared';
import { ROUTES } from '../../src/lib/routes';
import { ApiError, api } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { Button, Card, IconTile, Screen, SegmentedControl, SkyHero, Txt, space } from '../../src/ui';
import { ChoiceCards } from '../../src/features/onboarding/ChoiceCards';
import { TextField } from '../../src/features/forms/TextField';
import { DailyGoalChips } from '../../src/features/onboarding/DailyGoalChips';
import { GradePicker } from '../../src/features/onboarding/GradePicker';
import { StepShell } from '../../src/features/onboarding/StepShell';
import { TargetScoreStepper } from '../../src/features/onboarding/TargetScoreStepper';
import { romanGroup } from '../../src/lib/format';

const GROUP_HINT: Record<ExamGroup, string> = {
  1: 'Texniki',
  2: 'İqtisadi',
  3: 'Humanitar',
  4: 'Tibb',
  5: 'İncəsənət',
};

const GENDER_OPTIONS = [
  { value: 'female' as Gender, title: 'Qız' },
  { value: 'male' as Gender, title: 'Oğlan' },
];

const AGE_OPTIONS = [14, 15, 16, 17, 18].map((age) => ({
  value: age,
  title: age === 18 ? '18+' : String(age),
  subtitle: 'yaş',
  accessibilityLabel: age === 18 ? '18 və daha böyük yaş' : `${age} yaş`,
}));

type Channel = 'email' | 'phone';
type FieldErrors = { name?: string; identifier?: string; password?: string };

const TOTAL_STEPS = 4;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HAS_LETTER = /[A-Za-zƏəÖöÜüĞğİıŞşÇç]/;
const HAS_DIGIT = /\d/;

/** "+994 50 123 45 67", "0501234567" və s. formaları vahid E.164 formasına gətirir. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('994')) return `+${digits}`;
  if (digits.startsWith('0')) return `+994${digits.slice(1)}`;
  return `+994${digits}`;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { p } = useTheme();
  const { height, width } = useWindowDimensions();

  const setSession = useAppStore((state) => state.setSession);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const updateOnboardingPrefs = useAppStore((state) => state.updateOnboardingPrefs);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<Grade>(11);
  const [examGroup, setExamGroup] = useState<ExamGroup>(1);
  const [gender, setGender] = useState<Gender | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const [targetScore, setTargetScore] = useState(260);
  const [dailyGoal, setDailyGoal] = useState<number>(DEFAULT_DAILY_GOAL_MINUTES);
  const [channel, setChannel] = useState<Channel>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+994');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [verifyPending, setVerifyPending] = useState<{
    channel: 'email' | 'whatsapp';
    target: string;
    token: string;
  } | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);

  const hasMinLen = password.length >= 8;
  const hasLetterAndDigit = HAS_LETTER.test(password) && HAS_DIGIT.test(password);

  const goBack = () => setStep((current) => Math.max(0, current - 1));

  const submitRegistration = async () => {
    const nextErrors: FieldErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Ad və soyadı yaz.';

    if (channel === 'email') {
      if (!EMAIL_REGEX.test(email.trim())) nextErrors.identifier = 'Düzgün e-poçt ünvanı yaz.';
    } else if (!AZ_PHONE_E164_REGEX.test(normalizePhone(phone))) {
      nextErrors.identifier = 'Nömrəni +994501234567 formasında yaz.';
    }

    if (password.length < 8) {
      nextErrors.password = 'Şifrə ən azı 8 simvol olmalıdır.';
    } else if (!HAS_LETTER.test(password) || !HAS_DIGIT.test(password)) {
      nextErrors.password = 'Şifrədə ən azı 1 hərf və 1 rəqəm olmalıdır.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: RegisterInput = {
      fullName: name.trim(),
      password,
      ...(gender ? { gender } : {}),
      ...(age ? { birthYear: new Date().getFullYear() - age } : {}),
      grade,
      examGroup,
      targetScore,
      ...(channel === 'email' ? { email: email.trim() } : { phone: normalizePhone(phone) }),
    };

    setBusy(true);
    setFormError(null);

    try {
      const response = await api.auth.register(payload);

      setSession({
        accessToken: response.tokens.accessToken,
        refreshToken: response.tokens.refreshToken,
        user: response.user,
      });

      updateOnboardingPrefs({
        fullName: payload.fullName,
        grade,
        examGroup,
        targetScore,
        dailyGoalMinutes: dailyGoal,
      });

      await api.auth
        .updateOnboarding(
          { fullName: payload.fullName, grade, examGroup, targetScore, dailyGoalMinutes: dailyGoal },
          response.tokens.accessToken
        )
        .catch(() => {
          // Profil yenilənməsə də hesab yaradılıb — istifadəçini bloklamırıq.
        });

      const verifyChannel: 'email' | 'whatsapp' = channel === 'email' ? 'email' : 'whatsapp';
      const verifyTarget = channel === 'email' ? email.trim().toLowerCase() : normalizePhone(phone);

      try {
        await api.auth.sendVerification({
          channel: verifyChannel,
          target: verifyTarget,
          purpose: 'register',
        });
        setVerifyPending({
          channel: verifyChannel,
          target: verifyTarget,
          token: response.tokens.accessToken,
        });
        return;
      } catch {
        // E-poçt/WhatsApp göndərmə servisi hələ qoşulmayıbsa istifadəçini bloklamırıq.
      }

      completeOnboarding();
      router.replace(ROUTES.today);
    } catch (error) {
      if (error instanceof ApiError && (error.code === 'EMAIL_ALREADY_EXISTS' || error.code === 'PHONE_ALREADY_EXISTS')) {
        setFieldErrors({ identifier: error.message });
      } else {
        setFormError(error instanceof ApiError ? error.message : 'Qeydiyyat alınmadı. Yenidən cəhd et.');
      }
    } finally {
      setBusy(false);
    }
  };

  /* ---------------------------- 1. Xoş gəldin ---------------------------- */
  if (step === 0) {
    return (
      <Screen
        hero={
          <SkyHero
            height={Math.round(height * 0.6)}
            mood="happy"
            mascotSize={Math.round(Math.min(width * 0.64, height * 0.34, 280))}
          />
        }
      >
        <View style={{ gap: space.xs, marginTop: space.lg, alignItems: 'center' }}>
          <Txt variant="title1" align="center" accessibilityRole="header">
            Salam! Mən Tusi.
          </Txt>
          <Txt variant="body" tone="secondary" align="center" style={{ maxWidth: 340 }}>
            Buraxılış imtahanına sakit və planlı hazırlaşmağına kömək edəcəyəm. Gündə 20–30 dəqiqə kifayətdir.
          </Txt>
        </View>

        <View style={{ marginTop: space.xl, gap: space.xs }}>
          <Button label="Başlayaq" onPress={() => setStep(1)} />
          <Button label="Hesabım var" variant="ghost" onPress={() => router.push(ROUTES.login)} />
        </View>
      </Screen>
    );
  }

  /* ------------------------------ 2. Səni tanıyaq ------------------------------ */
  if (step === 1) {
    return (
      <StepShell
        step={1}
        total={TOTAL_STEPS}
        onBack={goBack}
        footer={{
          label: 'Davam et',
          onPress: () => setStep(2),
          disabled: name.trim().length < 2 || gender === null || age === null,
        }}
      >
        <View style={{ gap: space.xs }}>
          <Txt variant="title1" accessibilityRole="header">
            Səni tanıyaq
          </Txt>
          <Txt variant="footnote" tone="secondary">
            Plan sənin sinfinə və qrupuna uyğun qurulacaq.
          </Txt>
        </View>

        <TextField
          label="Ad və soyad"
          value={name}
          onChangeText={setName}
          placeholder="Məsələn, Aysel Məmmədova"
          autoCapitalize="words"
          error={fieldErrors.name ?? null}
          accessibilityLabel="Ad və soyad"
        />

        <View style={{ gap: space.xs }}>
          <Txt variant="footnote" tone="secondary">
            Cins
          </Txt>
          <ChoiceCards options={GENDER_OPTIONS} value={gender} onChange={setGender} minHeight={64} />
        </View>

        <View style={{ gap: space.xs }}>
          <Txt variant="footnote" tone="secondary">
            Yaşın
          </Txt>
          <ChoiceCards options={AGE_OPTIONS} value={age} onChange={setAge} minHeight={76} />
        </View>

        <View style={{ gap: space.xs }}>
          <Txt variant="footnote" tone="secondary">
            Sinfin
          </Txt>
          <GradePicker value={grade} onChange={setGrade} />
        </View>

        <View style={{ gap: space.xs }}>
          <Txt variant="footnote" tone="secondary">
            İmtahan qrupu
          </Txt>
          <ChoiceCards
            options={EXAM_GROUPS.map((group) => ({
              value: group,
              title: romanGroup(group),
              subtitle: GROUP_HINT[group],
              accessibilityLabel: `${romanGroup(group)} qrup, ${GROUP_HINT[group]}`,
            }))}
            value={examGroup}
            onChange={setExamGroup}
            columns={3}
          />
        </View>
      </StepShell>
    );
  }

  /* -------------------------------- 3. Hədəf -------------------------------- */
  if (step === 2) {
    return (
      <StepShell
        step={2}
        total={TOTAL_STEPS}
        onBack={goBack}
        footer={{ label: 'Davam et', onPress: () => setStep(3) }}
      >
        <View style={{ gap: space.xs }}>
          <Txt variant="title1" accessibilityRole="header">
            Hədəfini qoyaq
          </Txt>
          <Txt variant="footnote" tone="secondary">
            Bu, istiqamət üçündür. Sonra dəyişə bilərsən.
          </Txt>
        </View>

        <Card tone="surface" padding="lg">
          <TargetScoreStepper value={targetScore} onChange={setTargetScore} />
        </Card>

        <View style={{ gap: space.xs }}>
          <Txt variant="footnote" tone="secondary">
            Gündəlik hədəf
          </Txt>
          <DailyGoalChips value={dailyGoal} onChange={setDailyGoal} />
          <Txt variant="footnote" tone="tertiary">
            Kiçik və müntəzəm addım daha yaxşı nəticə verir.
          </Txt>
        </View>
      </StepShell>
    );
  }

  const confirmOtp = async () => {
    if (!verifyPending) return;
    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setOtpError('6 rəqəmli təsdiq kodunu yaz.');
      return;
    }
    setOtpBusy(true);
    setOtpError(null);
    try {
      await api.auth.verifyCode(
        {
          channel: verifyPending.channel,
          target: verifyPending.target,
          purpose: 'register',
          code: cleaned,
        },
        verifyPending.token
      );
      completeOnboarding();
      router.replace(ROUTES.today);
    } catch (reason) {
      setOtpError(reason instanceof ApiError ? reason.message : 'Kod təsdiqlənmədi. Yenidən cəhd et.');
    } finally {
      setOtpBusy(false);
    }
  };

  if (verifyPending) {
    return (
      <StepShell
        step={3}
        total={TOTAL_STEPS}
        onBack={() => {
          completeOnboarding();
          router.replace(ROUTES.today);
        }}
        footer={{
          label: 'Təsdiqlə',
          onPress: () => void confirmOtp(),
          loading: otpBusy,
        }}
      >
        <View style={{ gap: space.xs }}>
          <Txt variant="title1" accessibilityRole="header">
            Hesabını təsdiqlə
          </Txt>
          <Txt variant="footnote" tone="secondary">
            {verifyPending.target} ünvanına 6 rəqəmli təsdiq kodu göndərdik.
          </Txt>
        </View>

        <Card tone="surface">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <IconTile icon={ShieldCheck} color={p.accent} size={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="callout">
                {verifyPending.channel === 'email' ? 'E-poçt təsdiqi' : 'WhatsApp təsdiqi'}
              </Txt>
              <Txt variant="footnote" tone="secondary">
                Kod 10 dəqiqə ərzində etibarlıdır.
              </Txt>
            </View>
          </View>
        </Card>

        <TextField
          label="6 rəqəmli kod"
          value={otpCode}
          onChangeText={(val) => setOtpCode(val.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          maxLength={6}
          error={otpError}
          accessibilityLabel="6 rəqəmli təsdiq kodu"
        />

        <Button
          label="Sonra təsdiqlə"
          variant="ghost"
          onPress={() => {
            completeOnboarding();
            router.replace(ROUTES.today);
          }}
        />
      </StepShell>
    );
  }

  /* -------------------------------- 4. Hesab -------------------------------- */
  return (
    <StepShell
      step={3}
      total={TOTAL_STEPS}
      onBack={goBack}
      footer={{
        label: 'Hesab yarat',
        onPress: () => void submitRegistration(),
        loading: busy,
      }}
    >
      <View style={{ gap: space.xs }}>
        <Txt variant="title1" accessibilityRole="header">
          Hesabını yarat
        </Txt>
        <Txt variant="footnote" tone="secondary">
          Planın və nəticələrin hesabında saxlanılır. Şagird kodun avtomatik yaranır.
        </Txt>
      </View>

      <SegmentedControl
        options={[
          { value: 'email', label: 'E-poçt' },
          { value: 'phone', label: 'Telefon' },
        ]}
        value={channel}
        onChange={(next) => {
          setChannel(next);
          setFieldErrors({});
        }}
      />

      {channel === 'email' ? (
        <TextField
          label="E-poçt"
          value={email}
          onChangeText={setEmail}
          placeholder="ad@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={fieldErrors.identifier ?? null}
          accessibilityLabel="E-poçt"
        />
      ) : (
        <TextField
          label="Telefon"
          value={phone}
          onChangeText={setPhone}
          placeholder="+994501234567"
          keyboardType="phone-pad"
          error={fieldErrors.identifier ?? null}
          accessibilityLabel="Telefon nömrəsi"
        />
      )}

      <TextField
        label="Şifrə"
        value={password}
        onChangeText={setPassword}
        placeholder="Ən azı 8 simvol, hərf və rəqəm"
        secure
        autoCapitalize="none"
        error={fieldErrors.password ?? null}
        accessibilityLabel="Şifrə"
      />

      <View style={{ gap: space.xxs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          {hasMinLen ? <Check size={14} color={p.positive} /> : <Circle size={14} color={p.textTertiary} />}
          <Txt variant="caption" tone={hasMinLen ? 'positive' : 'tertiary'}>
            Ən azı 8 simvol
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          {hasLetterAndDigit ? (
            <Check size={14} color={p.positive} />
          ) : (
            <Circle size={14} color={p.textTertiary} />
          )}
          <Txt variant="caption" tone={hasLetterAndDigit ? 'positive' : 'tertiary'}>
            Ən azı 1 hərf və 1 rəqəm
          </Txt>
        </View>
      </View>

      {formError ? (
        <Txt variant="footnote" tone="negative">
          {formError}
        </Txt>
      ) : null}

      <Button
        label="Hesabım var"
        variant="ghost"
        onPress={() => router.push(ROUTES.login)}
        style={{ alignSelf: 'center' }}
      />
    </StepShell>
  );
}
