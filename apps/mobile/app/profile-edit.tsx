import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { EXAM_GROUPS, updateOnboardingSchema, type ExamGroup, type Gender, type Grade, type UserProfile } from '@biliklab/shared';
import { TextField } from '../src/features/forms/TextField';
import { ChoiceCards } from '../src/features/onboarding/ChoiceCards';
import { DailyGoalChips } from '../src/features/onboarding/DailyGoalChips';
import { GradePicker } from '../src/features/onboarding/GradePicker';
import { TargetScoreStepper } from '../src/features/onboarding/TargetScoreStepper';
import { ApiError, api } from '../src/lib/api';
import { romanGroup } from '../src/lib/format';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { Button, Card, IconButton, Screen, Txt, space } from '../src/ui';

const genderOptions = [
  { value: 'female' as const, title: 'Qız' },
  { value: 'male' as const, title: 'Oğlan' },
];

export default function ProfileEditScreen() {
  const ready = useAppStore((state) => state.hasHydrated);
  const accessToken = useAppStore((state) => state.accessToken);
  const profile = useAppStore((state) => state.user);
  if (!ready) return null;
  if (!accessToken) return <Redirect href={ROUTES.login} />;
  if (profile.profileSetupRequired) return <Redirect href={ROUTES.profileSetup} />;
  return <ProfileForm key={profile.id} profile={profile} accessToken={accessToken} />;
}

function ProfileForm({ profile, accessToken }: { profile: UserProfile; accessToken: string }) {
  const router = useRouter();
  const { p } = useTheme();
  const setUserProfile = useAppStore((state) => state.setUserProfile);
  const [fullName, setFullName] = useState(profile.fullName);
  const [birthYear, setBirthYear] = useState(profile.birthYear?.toString() ?? '');
  const [gender, setGender] = useState<Gender | null>(profile.gender);
  const [grade, setGrade] = useState<Grade>(profile.grade);
  const [group, setGroup] = useState<ExamGroup>(profile.examGroup);
  const [score, setScore] = useState(Math.min(300, Math.max(100, profile.targetScore)));
  const [minutes, setMinutes] = useState(profile.dailyGoalMinutes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => router.canGoBack() ? router.back() : router.replace(ROUTES.settings);
  const save = async () => {
    if (busy) return;
    setError(null);
    const year = birthYear ? Number(birthYear) : null;
    if (birthYear && (!/^\d{4}$/.test(birthYear) || year! < 1990 || year! > 2020)) {
      setError('Doğum ilini 4 rəqəmlə düzgün yaz.');
      return;
    }
    const payload = {
      ...(fullName.trim() !== profile.fullName ? { fullName: fullName.trim() } : {}),
      gender, birthYear: year, grade, examGroup: group, targetScore: score, dailyGoalMinutes: minutes,
    };
    const parsed = updateOnboardingSchema.safeParse(payload);
    if (!parsed.success) {
      setError('Profil məlumatlarını yoxla.');
      return;
    }
    setBusy(true);
    try {
      setUserProfile(await api.auth.updateOnboarding(parsed.data, accessToken));
      close();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Profil saxlanmadı. Yenidən cəhd et.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Profili düzəlt" headerRight={
      <IconButton icon={<ArrowLeft size={20} color={p.text} />} onPress={close} accessibilityLabel="Geri" />
    }>
      <Card style={{ gap: space.md }}>
        <TextField label="Ad və soyad" value={fullName} onChangeText={setFullName} maxLength={80} autoCapitalize="words" />
        {profile.email ? <Txt variant="footnote" tone="secondary">{profile.email}</Txt> : null}
        <TextField label="Doğum ili" value={birthYear} onChangeText={setBirthYear} keyboardType="number-pad" maxLength={4} />
        <Txt variant="footnote" tone="secondary">Cins</Txt>
        <ChoiceCards options={genderOptions} value={gender} onChange={setGender} minHeight={60} />
      </Card>
      <Card style={{ marginTop: space.md, gap: space.md }}>
        <Txt variant="footnote" tone="secondary">Sinif</Txt>
        <GradePicker value={grade} onChange={setGrade} />
        <Txt variant="footnote" tone="secondary">İmtahan qrupu</Txt>
        <ChoiceCards options={EXAM_GROUPS.map((value) => ({
          value, title: romanGroup(value), accessibilityLabel: `${romanGroup(value)} qrup`,
        }))} value={group} onChange={setGroup} columns={3} minHeight={60} />
        <TargetScoreStepper value={score} onChange={setScore} />
        <Txt variant="footnote" tone="secondary">Gündəlik hədəf</Txt>
        <DailyGoalChips value={minutes} onChange={setMinutes} />
      </Card>
      <View style={{ marginTop: space.md, gap: space.sm }}>
        {error ? <Txt variant="footnote" tone="negative">{error}</Txt> : null}
        <Button label="Saxla" onPress={() => void save()} loading={busy} />
      </View>
    </Screen>
  );
}
