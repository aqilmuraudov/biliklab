import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Minus, Plus, Settings } from 'lucide-react-native';
import type { BillingStatusDto, UpdateOnboardingInput } from '@biliklab/shared';
import { ApiError, api } from '../../src/lib/api';
import { ordinalAz, romanGroup } from '../../src/lib/format';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  IconButton,
  Screen,
  SectionHeader,
  Txt,
  space,
  typeScale,
} from '../../src/ui';
import { inputStyle } from '../../src/features/profile/input';
import { ParentLockCard } from '../../src/features/profile/ParentLockCard';

const NETWORK_MESSAGE = 'İnternet bağlantısını yoxla və yenidən cəhd et.';
const TARGET_STEP = 10;
const GOAL_STEP = 5;

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getFullYear()}`;
}

/** Profil tabı: şagird kimliyi, hədəf, valideyn nəzarəti və abunəlik. Ayarlar ayrıca ekrandadır. */
export default function ProfileScreen() {
  const router = useRouter();
  const { p } = useTheme();

  const accessToken = useAppStore((state) => state.accessToken);
  const user = useAppStore((state) => state.user);
  const setUserProfile = useAppStore((state) => state.setUserProfile);
  const updateOnboardingPrefs = useAppStore((state) => state.updateOnboardingPrefs);
  const setParentLinkStatus = useAppStore((state) => state.setParentLinkStatus);

  const [billing, setBilling] = useState<BillingStatusDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoNote, setPromoNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const [profileRes, billingRes, parentRes] = await Promise.allSettled([
        api.auth.me(accessToken),
        api.billing.status(accessToken),
        api.parent.status(accessToken),
      ]);

      if (profileRes.status === 'fulfilled') setUserProfile(profileRes.value);
      if (billingRes.status === 'fulfilled') setBilling(billingRes.value);
      if (parentRes.status === 'fulfilled') setParentLinkStatus(parentRes.value);

      setError(
        profileRes.status === 'fulfilled'
          ? null
          : profileRes.reason instanceof ApiError
            ? profileRes.reason.message
            : NETWORK_MESSAGE
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, setParentLinkStatus, setUserProfile]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const settingsButton = (
    <IconButton
      icon={<Settings size={20} color={p.text} />}
      onPress={() => router.push(ROUTES.settings)}
      accessibilityLabel="Ayarlar"
    />
  );

  if (!accessToken) {
    return (
      <Screen title="Profil" headerRight={settingsButton} inTabs>
        <EmptyState
          title="Hesabına daxil ol"
          body="Ad, hədəf və valideyn hesabatı hesabına bağlıdır."
          actionLabel="Daxil ol"
          onAction={() => router.push(ROUTES.login)}
          mood="happy"
        />
      </Screen>
    );
  }

  const saveGoals = async (patch: UpdateOnboardingInput) => {
    setSavingGoal(true);
    setGoalError(null);
    updateOnboardingPrefs({
      targetScore: patch.targetScore ?? user.targetScore,
      dailyGoalMinutes: patch.dailyGoalMinutes ?? user.dailyGoalMinutes,
    });

    try {
      const updated = await api.auth.updateOnboarding(patch, accessToken);
      setUserProfile(updated);
    } catch (e) {
      setGoalError(e instanceof ApiError ? e.message : 'Hədəf yadda saxlanmadı.');
    } finally {
      setSavingGoal(false);
    }
  };

  const redeemPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (code.length < 3) {
      setPromoNote({ ok: false, text: 'Promo kod minimum 3 simvol olmalıdır.' });
      return;
    }

    setPromoBusy(true);
    setPromoNote(null);
    try {
      const status = await api.billing.redeemPromo({ code }, accessToken);
      setBilling(status);
      setPromoNote({ ok: status.isPro, text: status.isPro ? 'Pro aktivdir.' : 'Bu kod üçün Pro açılmadı.' });
      setPromoCode('');
    } catch (e) {
      setPromoNote({ ok: false, text: e instanceof ApiError ? e.message : 'Promo kod tətbiq olunmadı.' });
    } finally {
      setPromoBusy(false);
    }
  };

  const isPro = billing?.isPro ?? user.isPro;
  const planLabel = isPro ? 'Pro aktivdir' : 'Pulsuz plan';
  const identityFootnote = `${ordinalAz(user.grade)} sinif, ${romanGroup(user.examGroup)} qrup`;

  return (
    <Screen
      title="Profil"
      headerRight={settingsButton}
      inTabs
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={p.accent} />}
    >

      {!user.id && loading ? (
        <ActivityIndicator color={p.accent} style={{ marginTop: space.xxl }} />
      ) : !user.id ? (
        <EmptyState
          title="Profil yüklənmədi"
          body={error ?? NETWORK_MESSAGE}
          actionLabel="Yenidən cəhd et"
          onAction={() => void load()}
          mood="think"
        />
      ) : (
        <>
          {error ? (
            <Txt variant="footnote" tone="negative" style={{ marginBottom: space.sm }}>
              {error}
            </Txt>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar name={user.fullName} size={64} />
            <View style={{ flex: 1 }}>
              <Txt variant="title2">
                {user.fullName || 'Ad daxil edilməyib'}
              </Txt>
              <Txt variant="footnote" tone="secondary" style={{ marginTop: 2 }}>
                {identityFootnote}
              </Txt>
            </View>
          </View>

          <View style={{ marginTop: space.lg }}>
            <Card>
              <Txt variant="caption" tone="secondary">
                Şagird kodu
              </Txt>
              <Text selectable style={[typeScale.callout, { color: p.text, marginTop: space.xxs }]}>
                {user.studentUid || '—'}
              </Text>
              {user.email ? (
                <Txt variant="footnote" tone="tertiary" style={{ marginTop: space.xxs }}>
                  {user.email}
                </Txt>
              ) : null}
            </Card>
          </View>

          <View style={{ marginTop: space.xxl }}>
            <SectionHeader title="Hədəf" />
            <Card>
              <StepperRow
                label="Hədəf bal"
                value={`${user.targetScore}`}
                unit="bal"
                onDecrease={() =>
                  void saveGoals({ targetScore: Math.max(100, user.targetScore - TARGET_STEP) })
                }
                onIncrease={() =>
                  void saveGoals({ targetScore: Math.min(300, user.targetScore + TARGET_STEP) })
                }
              />
              <View style={{ height: 1, backgroundColor: p.hairline, marginVertical: space.sm }} />
              <StepperRow
                label="Gündəlik oxuma hədəfi"
                value={`${user.dailyGoalMinutes}`}
                unit="dəq"
                onDecrease={() =>
                  void saveGoals({ dailyGoalMinutes: Math.max(10, user.dailyGoalMinutes - GOAL_STEP) })
                }
                onIncrease={() =>
                  void saveGoals({ dailyGoalMinutes: Math.min(240, user.dailyGoalMinutes + GOAL_STEP) })
                }
              />
              {savingGoal ? (
                <Txt variant="footnote" tone="tertiary" style={{ marginTop: space.xs }}>
                  Yadda saxlanır…
                </Txt>
              ) : null}
              {goalError ? (
                <Txt variant="footnote" tone="negative" style={{ marginTop: space.xs }}>
                  {goalError}
                </Txt>
              ) : null}
            </Card>
          </View>

          <View style={{ marginTop: space.xxl }}>
            <SectionHeader title="Valideyn" />
            <ParentLockCard />
          </View>

          <View style={{ marginTop: space.xxl }}>
            <SectionHeader title="Abunəlik" />
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt variant="callout">{planLabel}</Txt>
                {billing?.expiresAt ? (
                  <Txt variant="footnote" tone="tertiary" tabular>
                    {formatDate(billing.expiresAt)}
                  </Txt>
                ) : null}
              </View>
              <Txt variant="footnote" tone="secondary" style={{ marginTop: space.xs }}>
                {isPro
                  ? 'Bütün sınaq imtahanları və gündəlik izahlar açıqdır.'
                  : 'Pro ilə bütün sınaq imtahanları və gündəlik izahlar açılır.'}
              </Txt>

              <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.md, alignItems: 'center' }}>
                <TextInput
                  value={promoCode}
                  onChangeText={(value) => setPromoCode(value.toUpperCase())}
                  accessibilityLabel="Promo kod"
                  placeholder="Promo kod"
                  placeholderTextColor={p.textTertiary}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={[inputStyle(p), { flex: 1, minWidth: 0, backgroundColor: p.surface }]}
                />
                <Button
                  label="Aktivləşdir"
                  variant="primary"
                  size="md"
                  fullWidth={false}
                  loading={promoBusy}
                  onPress={() => void redeemPromo()}
                />
              </View>

              {promoNote ? (
                <Txt
                  variant="footnote"
                  tone={promoNote.ok ? 'positive' : 'negative'}
                  style={{ marginTop: space.xs }}
                >
                  {promoNote.text}
                </Txt>
              ) : null}
            </Card>
          </View>

        </>
      )}
    </Screen>
  );
}

function StepperRow({
  label,
  value,
  unit,
  onDecrease,
  onIncrease,
}: {
  label: string;
  value: string;
  unit: string;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  const { p } = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={{ flex: 1 }}>
        <Txt variant="footnote" tone="secondary">
          {label}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.xxs, marginTop: 2 }}>
          <Txt variant="title2" tabular>
            {value}
          </Txt>
          <Txt variant="footnote" tone="secondary">
            {unit}
          </Txt>
        </View>
      </View>

      <IconButton
        icon={<Minus size={18} color={p.text} />}
        onPress={onDecrease}
        accessibilityLabel={`${label}: azalt`}
      />
      <IconButton
        icon={<Plus size={18} color={p.text} />}
        onPress={onIncrease}
        accessibilityLabel={`${label}: artır`}
      />
    </View>
  );
}
