import { useState } from 'react';
import { Linking, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Circle, ShieldCheck } from 'lucide-react-native';
import { DEFAULT_DAILY_GOAL_MINUTES, EXAM_GROUPS } from '@biliklab/shared';
import type { ExamGroup, Gender, Grade } from '@biliklab/shared';
import { ROUTES } from '../../src/lib/routes';
import { ApiError, api } from '../../src/lib/api';
import type { RegisterApiInput } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  Button,
  Card,
  GoogleMark,
  IconTile,
  Screen,
  SegmentedControl,
  SkyHero,
  Txt,
  space,
} from '../../src/ui';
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
type FieldErrors = { name?: string; identifier?: string; password?: string; confirmPassword?: string };

const TOTAL_STEPS = 4;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Yalnız Azərbaycanda fəaliyyət göstərən operatorların nömrələri. */
const AZ_OPERATOR_PHONE = /^\+994(?:10|50|51|55|60|70|77|99)\d{7}$/;
const HAS_LETTER = /[A-Za-zƏəÖöÜüĞğİıŞşÇç]/;
const HAS_DIGIT = /\d/;
/** Ad/soyadda icazə verilən simvollar: Latın + Azərbaycan hərfləri, boşluq, tire, apostrof. */
const NAME_ALLOWED_CHARS = /^[A-Za-zƏəÖöÜüĞğİıŞşÇç\s'-]+$/;
const NAME_VOWELS = /[aeiouəıöüAEIOUƏİIÖÜ]/;
/** Real olmayan, sınaq üçün yazılan adlar. */
const PLACEHOLDER_NAME_WORDS = ['test', 'fake', 'admin', 'user', 'adminuser'];

/**
 * Ad və soyad üçün ciddi yoxlama: ən azı 2 söz, hər söz ən azı 2 hərf,
 * yalnız hərflər/tire/apostrof, hər sözdə sait, rəqəm və simvol yoxdur.
 * Qayda pozulubsa Azərbaycanca izah qaytarır, keçərsə `null`.
 */
function validateFullName(raw: string): string | null {
  const value = raw.trim().replace(/\s+/g, ' ');
  if (value.length === 0) return 'Ad və soyadı yaz.';

  const words = value.split(' ');
  if (words.length < 2) return 'Adı və soyadı ayrı yaz (məsələn, Aysel Məmmədova).';

  for (const word of words) {
    if (word.length < 2) return 'Hər ad və soyad ən azı 2 hərfdən olmalıdır.';
    if (!NAME_ALLOWED_CHARS.test(word)) {
      return 'Yalnız hərflər, tire və apostrof istifadə et. Rəqəm və digər simvollar olmaz.';
    }
    if (!NAME_VOWELS.test(word)) return 'Ad və soyad sait hərfsiz ola bilməz. Düzgün yaz.';
  }

  if (words.some((word) => PLACEHOLDER_NAME_WORDS.includes(word.toLowerCase()))) {
    return 'Real ad və soyad yaz. Sınaq üçün adlar qəbul edilmir.';
  }

  return null;
}

/** "+994 50 123 45 67", "0501234567" və s. formaları vahid E.164 formasına gətirir. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('994')) return `+${digits}`;
  if (digits.startsWith('0')) return `+994${digits.slice(1)}`;
  return `+994${digits}`;
}

/** Backend xətası kimlik (e-poçt/telefon) sahəsinə aiddirsə onu orada göstəririk. */
const IDENTIFIER_ERROR_CODES = [
  'EMAIL_ALREADY_EXISTS',
  'PHONE_ALREADY_EXISTS',
  'INVALID_EMAIL_DOMAIN',
];

export default function OnboardingScreen() {
  return <StudentOnboarding />;
}

export function StudentOnboarding({ googleSetup = false }: { googleSetup?: boolean }) {
  const router = useRouter();
  const { p } = useTheme();
  const { height, width } = useWindowDimensions();

  const setSession = useAppStore((state) => state.setSession);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const updateOnboardingPrefs = useAppStore((state) => state.updateOnboardingPrefs);
  const accessToken = useAppStore((state) => state.accessToken);
  const profile = useAppStore((state) => state.user);
  const setUserProfile = useAppStore((state) => state.setUserProfile);
  const logout = useAppStore((state) => state.logout);

  const [step, setStep] = useState(googleSetup ? 1 : 0);
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [grade, setGrade] = useState<Grade>(11);
  const [examGroup, setExamGroup] = useState<ExamGroup>(1);
  const [gradeChosen, setGradeChosen] = useState(!googleSetup);
  const [groupChosen, setGroupChosen] = useState(!googleSetup);
  const [gender, setGender] = useState<Gender | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const [targetScore, setTargetScore] = useState(260);
  const [dailyGoal, setDailyGoal] = useState<number>(DEFAULT_DAILY_GOAL_MINUTES);
  const [channel, setChannel] = useState<Channel>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+994');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [verifyPending, setVerifyPending] = useState<{
    channel: 'email' | 'whatsapp';
    target: string;
  } | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  const hasMinLen = password.length >= 8;
  const hasLetterAndDigit = HAS_LETTER.test(password) && HAS_DIGIT.test(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const nameError = fieldErrors.name ?? (nameTouched ? validateFullName(name) : null);

  const verifyChannel: 'email' | 'whatsapp' = channel === 'email' ? 'email' : 'whatsapp';
  const verifyTarget = channel === 'email' ? email.trim().toLowerCase() : normalizePhone(phone);

  const goBack = () => setStep((current) => Math.max(0, current - 1));

  const prefsPayload = () => ({
    fullName: name.trim(),
    grade,
    examGroup,
    targetScore,
    dailyGoalMinutes: dailyGoal,
  });

  const buildPayload = (): Omit<RegisterApiInput, 'verificationCode' | 'confirmPassword'> => ({
    fullName: name.trim(),
    password,
    ...(gender ? { gender } : {}),
    ...(age ? { birthYear: new Date().getFullYear() - age } : {}),
    grade,
    examGroup,
    targetScore,
    ...(channel === 'email' ? { email: email.trim().toLowerCase() } : { phone: normalizePhone(phone) }),
  });

  const saveGoogleProfile = async () => {
    if (!accessToken || !gender || age === null || !gradeChosen || !groupChosen || busy) return;
    setBusy(true);
    setFormError(null);
    try {
      const updated = await api.auth.completeProfile({
        grade, examGroup, gender, birthYear: new Date().getFullYear() - age,
        targetScore, dailyGoalMinutes: dailyGoal,
      }, accessToken);
      if (updated.profileSetupRequired !== false) {
        setFormError('Profil təsdiqlənmədi. Yenidən cəhd et.');
        return;
      }
      setUserProfile(updated);
    } catch (reason) {
      setFormError(reason instanceof ApiError ? reason.message : 'Profil saxlanmadı. Yenidən cəhd et.');
    } finally {
      setBusy(false);
    }
  };

  const startGoogle = async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    setGoogleNotice(null);

    try {
      const status = await api.auth.googleStatus();
      if (!status.configured) {
        setGoogleNotice('Google ilə giriş tezliklə aktiv olacaq');
        return;
      }

      const started = await Linking.openURL(api.auth.googleStartUrl('biliklab://auth-callback'));
      if (!started) {
        setGoogleNotice('Brauzer açılmadı. Yenidən cəhd et.');
      }
    } catch (reason) {
      setGoogleNotice(
        reason instanceof ApiError ? reason.message : 'Google ilə giriş mümkün olmadı. Yenidən cəhd et.'
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  /** Step 4-ü tərk etmədən yalnız təsdiq kodu göndərir — hesab hələ yaradılmır. */
  const requestVerificationCode = async () => {
    const nextErrors: FieldErrors = {};

    const nameIssue = validateFullName(name);
    if (nameIssue) nextErrors.name = nameIssue;

    if (channel === 'email') {
      if (!EMAIL_REGEX.test(email.trim())) {
        nextErrors.identifier = 'Düzgün e-poçt ünvanı yaz.';
      }
    } else if (!AZ_OPERATOR_PHONE.test(normalizePhone(phone))) {
      nextErrors.identifier = 'Nömrəni +994501234567 formasında yaz. Operator dəstəklənmir.';
    }

    if (password.length < 8) {
      nextErrors.password = 'Şifrə ən azı 8 simvol olmalıdır.';
    } else if (!HAS_LETTER.test(password) || !HAS_DIGIT.test(password)) {
      nextErrors.password = 'Şifrədə ən azı 1 hərf və 1 rəqəm olmalıdır.';
    }

    if (nextErrors.password === undefined && confirmPassword !== password) {
      nextErrors.confirmPassword = 'Şifrələr uyğun deyil. Yenidən yaz.';
    }

    setFieldErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await api.auth.sendVerification({
        channel: verifyChannel,
        target: verifyTarget,
        purpose: 'register',
      });
      setOtpCode('');
      setOtpError(null);
      setVerifyPending({ channel: verifyChannel, target: verifyTarget });
    } catch (reason) {
      if (reason instanceof ApiError) {
        if (IDENTIFIER_ERROR_CODES.includes(reason.code)) {
          setFieldErrors({ identifier: reason.message });
        } else {
          setFormError(reason.message);
        }
      } else {
        setFormError('Təsdiq kodu göndərilmədi. Yenidən cəhd et.');
      }
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    if (!verifyPending || resendBusy) return;
    setResendBusy(true);
    setOtpError(null);
    try {
      await api.auth.sendVerification({
        channel: verifyPending.channel,
        target: verifyPending.target,
        purpose: 'register',
      });
      setOtpCode('');
    } catch (reason) {
      setOtpError(reason instanceof ApiError ? reason.message : 'Kod göndərilmədi. Yenidən cəhd et.');
    } finally {
      setResendBusy(false);
    }
  };

  const createAccount = async () => {
    if (!verifyPending) return;
    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setOtpError('6 rəqəmli təsdiq kodunu yaz.');
      return;
    }

    setOtpBusy(true);
    setOtpError(null);

    const payload: RegisterApiInput = {
      ...buildPayload(),
      confirmPassword,
      verificationCode: cleaned,
    };

    try {
      const response = await api.auth.register(payload);

      setSession({
        accessToken: response.tokens.accessToken,
        refreshToken: response.tokens.refreshToken,
        user: response.user,
      });

      updateOnboardingPrefs(prefsPayload());

      await api.auth
        .updateOnboarding(prefsPayload(), response.tokens.accessToken)
        .catch(() => {
          // Profil yenilənməsə də hesab yaradılıb — istifadəçini bloklamırıq.
        });

      completeOnboarding();
      router.replace(ROUTES.today);
    } catch (reason) {
      if (reason instanceof ApiError) {
        if (reason.code === 'INVALID_OTP' || reason.code === 'OTP_EXPIRED') {
          setOtpError(reason.message);
        } else if (IDENTIFIER_ERROR_CODES.includes(reason.code)) {
          // Kod düzgün olsa da identifikator artıq mövcuddur — Step 4-ə qayıdırıq.
          setVerifyPending(null);
          setFieldErrors({ identifier: reason.message });
          setFormError(reason.message);
        } else {
          setOtpError(reason.message);
        }
      } else {
        setOtpError('Hesab yaradılmadı. Yenidən cəhd et.');
      }
    } finally {
      setOtpBusy(false);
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
          <Button
            label="Google ilə davam et"
            variant="secondary"
            icon={<GoogleMark size={20} />}
            onPress={() => void startGoogle()}
            loading={googleBusy}
          />
          <Button label="Hesabım var" variant="ghost" onPress={() => router.push(ROUTES.login)} />
        </View>

        {googleNotice ? (
          <Txt variant="footnote" tone="secondary" align="center">
            {googleNotice}
          </Txt>
        ) : null}
      </Screen>
    );
  }

  /* ------------------------------ 2. Səni tanıyaq ------------------------------ */
  if (step === 1) {
    return (
      <StepShell
        step={googleSetup ? 0 : 1}
        total={googleSetup ? 2 : TOTAL_STEPS}
        onBack={googleSetup ? undefined : goBack}
        footer={{
          label: 'Davam et',
          onPress: () => {
            const issue = googleSetup ? null : validateFullName(name);
            if (issue) {
              setFieldErrors({ name: issue });
              return;
            }
            setFieldErrors({});
            setStep(2);
          },
          disabled: (!googleSetup && validateFullName(name) !== null)
            || gender === null || age === null || !gradeChosen || !groupChosen,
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

        {googleSetup ? (
          <Card tone="surface">
            <Txt variant="callout">{profile.fullName}</Txt>
            <Txt variant="footnote" tone="secondary">{profile.email}</Txt>
          </Card>
        ) : <TextField
          label="Ad və soyad"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFieldErrors((current) => ({ ...current, name: undefined }));
          }}
          onBlur={() => setNameTouched(true)}
          placeholder="Məsələn, Aysel Məmmədova"
          autoCapitalize="words"
          error={nameError}
          accessibilityLabel="Ad və soyad"
        />}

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
          <GradePicker value={gradeChosen ? grade : null} onChange={(choice) => {
            setGrade(choice);
            setGradeChosen(true);
          }} />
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
            value={groupChosen ? examGroup : null}
            onChange={(choice) => {
              setExamGroup(choice);
              setGroupChosen(true);
            }}
            columns={3}
          />
        </View>
        {googleSetup && <Button label="Hesabdan çıx" variant="ghost" onPress={() => {
          logout();
          router.replace(ROUTES.onboarding);
        }} />}
      </StepShell>
    );
  }

  /* -------------------------------- 3. Hədəf -------------------------------- */
  if (step === 2) {
    return (
      <StepShell
        step={googleSetup ? 1 : 2}
        total={googleSetup ? 2 : TOTAL_STEPS}
        onBack={goBack}
        footer={googleSetup
          ? { label: 'Saxla və başla', onPress: () => void saveGoogleProfile(), loading: busy }
          : { label: 'Davam et', onPress: () => setStep(3) }}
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
        {googleSetup && formError && <Txt variant="footnote" tone="negative">{formError}</Txt>}
      </StepShell>
    );
  }

  /* --------------------------- Təsdiq kodu ekranı --------------------------- */
  if (verifyPending) {
    return (
      <StepShell
        step={3}
        total={TOTAL_STEPS}
        onBack={() => {
          setVerifyPending(null);
          setOtpCode('');
          setOtpError(null);
        }}
        footer={{
          label: 'Təsdiqlə və hesab yarat',
          onPress: () => void createAccount(),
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
                Kod 10 dəqiqə ərzində etibarlıdır. Kod olmadan hesab yaradılmır.
              </Txt>
            </View>
          </View>
        </Card>

        <TextField
          label="6 rəqəmli kod"
          value={otpCode}
          onChangeText={(value) => setOtpCode(value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          maxLength={6}
          error={otpError}
          accessibilityLabel="6 rəqəmli təsdiq kodu"
        />

        <Button
          label="Kodu yenidən göndər"
          variant="ghost"
          onPress={() => void resendCode()}
          loading={resendBusy}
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
        label: 'Təsdiq kodu göndər',
        onPress: () => void requestVerificationCode(),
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
          setFormError(null);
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

      <TextField
        label="Təkrar şifrə"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Şifrəni təkrar yaz"
        secure
        autoCapitalize="none"
        error={fieldErrors.confirmPassword ?? null}
        accessibilityLabel="Təkrar şifrə"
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          {passwordsMatch ? (
            <Check size={14} color={p.positive} />
          ) : (
            <Circle size={14} color={p.textTertiary} />
          )}
          <Txt variant="caption" tone={passwordsMatch ? 'positive' : 'tertiary'}>
            Şifrələr uyğundur
          </Txt>
        </View>
      </View>

      {formError ? (
        <Txt variant="footnote" tone="negative">
          {formError}
        </Txt>
      ) : null}

      <View style={{ gap: space.xs }}>
        <Button
          label="Google ilə davam et"
          variant="secondary"
          icon={<GoogleMark size={20} />}
          onPress={() => void startGoogle()}
          loading={googleBusy}
        />
        {googleNotice ? (
          <Txt variant="footnote" tone="secondary" align="center">
            {googleNotice}
          </Txt>
        ) : null}
        <Button
          label="Hesabım var"
          variant="ghost"
          onPress={() => router.push(ROUTES.login)}
          style={{ alignSelf: 'center' }}
        />
      </View>
    </StepShell>
  );
}
