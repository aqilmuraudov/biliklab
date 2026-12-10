import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AI_DAILY_QUOTA, DEFAULT_DAILY_GOAL_MINUTES, maskAzerbaijanPhone } from '@biliklab/shared';
import type {
  AiQuotaDto,
  DashboardSummaryDto,
  ExamGroup,
  Grade,
  ParentLinkStatus,
  PlacementLevel,
  SubjectId,
  UserProfile,
} from '@biliklab/shared';
import { appStorage } from '../lib/storage';

export interface OnboardingPrefs {
  fullName?: string;
  grade: Grade;
  examGroup: ExamGroup;
  targetScore: number;
  dailyGoalMinutes?: number;
}

export interface ParentLockPayload {
  parentName: string;
  parentPhoneE164: string;
  method: 'whatsapp_inbound' | 'whatsapp_otp';
}

/** Adaptiv diaqnostika nəticəsi — fənn üzrə son yerləşmə səviyyəsi. */
export interface DiagnosticPlacementRecord {
  placementLevel: PlacementLevel;
  scorePct: number;
  detectedGapCount: number;
  completedAt: string;
}

/**
 * Hesab yoxkən istifadə olunan neytral profil. Uydurma ad, bal və ya ardıcıllıq YOXDUR —
 * bütün sahələr sıfır/boşdur, real məlumat yalnız API-dən gəlir.
 */
export const EMPTY_USER: UserProfile = {
  id: '',
  studentUid: '',
  email: null,
  phone: null,
  fullName: '',
  avatarUrl: null,
  grade: 11,
  gender: null,
  birthYear: null,
  examGroup: 1,
  subGroup: null,
  targetScore: 0,
  targetMajor: null,
  dailyGoalMinutes: DEFAULT_DAILY_GOAL_MINUTES,
  onboardingTutorialWatched: false,
  streakDays: 0,
  longestStreak: 0,
  totalXp: 0,
  lastActiveDate: null,
  role: 'student',
  isPro: false,
  createdAt: '',
};

/** Valideyn hələ qoşulmayıb — "bağlanmayıb" vəziyyəti. */
export const EMPTY_PARENT_LINK: ParentLinkStatus = {
  id: '',
  studentUid: '',
  parentName: '',
  parentPhoneMasked: '',
  verificationMethod: 'whatsapp_otp',
  isVerified: false,
  isLocked: false,
  reportFrequency: 'weekly',
  notifyInactivityDays: 3,
  parentPortalPath: '',
  verifiedAt: null,
  lockedAt: null,
};

export interface AppState {
  hasHydrated: boolean;
  user: UserProfile;
  onboardingCompleted: boolean;
  parentLink: ParentLinkStatus;
  selectedSubject: SubjectId;
  /** Öyrən ekranından konkret mövzu məşqinə keçid üçün. */
  pendingPracticeTopic: { topicId: string; titleAz: string; subjectId: SubjectId } | null;
  diagnosticPlacements: Partial<Record<SubjectId, DiagnosticPlacementRecord>>;
  /** Canlı API sessiyası üçün Bearer token; `null` olduqda tətbiq oflayn ehtiyatla işləyir. */
  accessToken: string | null;
  /** 30 günlük sessiya yeniləmə tokeni. */
  refreshToken: string | null;
  /** Canlı `/dashboard/summary` cavabı. */
  dashboardSummary: DashboardSummaryDto | null;
  /** Bugün istifadə olunan AI Repetitor ipucu sayı (pulsuz limit 2, Pro 15). */
  aiHintsUsedToday: number;
  /** Canlı serverdən gələn günlük AI limiti. */
  aiQuotaLimit: number;
  /** Oflayn paketin son sinxronizasiya versiyası; `null` olduqda hələ yüklənməyib. */
  offlineContentVersion: string | null;

  setHasHydrated: (hydrated: boolean) => void;
  completeOnboarding: () => void;
  updateOnboardingPrefs: (prefs: Partial<OnboardingPrefs>) => void;
  lockParentLink: (payload: ParentLockPayload) => void;
  setParentLinkStatus: (status: ParentLinkStatus | null) => void;
  setSelectedSubject: (subject: SubjectId) => void;
  setPendingPracticeTopic: (
    topic: { topicId: string; titleAz: string; subjectId: SubjectId } | null
  ) => void;
  saveDiagnosticPlacement: (
    subjectId: SubjectId,
    record: DiagnosticPlacementRecord
  ) => void;
  setAccessToken: (token: string | null) => void;
  setSession: (payload: {
    accessToken: string;
    refreshToken: string;
    user: UserProfile;
  }) => void;
  setUserProfile: (profile: UserProfile) => void;
  setDashboardSummary: (summary: DashboardSummaryDto | null) => void;
  setProStatus: (isPro: boolean) => void;
  setAiQuota: (quota: AiQuotaDto) => void;
  incrementAiHintsUsed: () => void;
  addLocalXp: (xpDelta: number, streakDays?: number) => void;
  setOfflineContentVersion: (version: string | null) => void;
  logout: () => void;
  resetOnboarding: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      hasHydrated: false,
      user: EMPTY_USER,
      onboardingCompleted: false,
      parentLink: EMPTY_PARENT_LINK,
      selectedSubject: 'math',
      pendingPracticeTopic: null,
      diagnosticPlacements: {},
      accessToken: null,
      refreshToken: null,
      dashboardSummary: null,
      aiHintsUsedToday: 0,
      aiQuotaLimit: AI_DAILY_QUOTA.free.text,
      offlineContentVersion: null,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      completeOnboarding: () => set({ onboardingCompleted: true }),

      updateOnboardingPrefs: (prefs) =>
        set((state) => ({
          user: {
            ...state.user,
            fullName: prefs.fullName ?? state.user.fullName,
            grade: prefs.grade ?? state.user.grade,
            examGroup: prefs.examGroup ?? state.user.examGroup,
            targetScore: prefs.targetScore ?? state.user.targetScore,
            dailyGoalMinutes: prefs.dailyGoalMinutes ?? state.user.dailyGoalMinutes,
          },
        })),

      lockParentLink: (payload) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            parentLink: {
              ...state.parentLink,
              parentName: payload.parentName,
              parentPhoneMasked: maskAzerbaijanPhone(payload.parentPhoneE164),
              verificationMethod: payload.method,
              isVerified: true,
              isLocked: true,
              verifiedAt: now,
              lockedAt: now,
            },
          };
        }),

      setParentLinkStatus: (status) =>
        set((state) => ({
          parentLink: status ?? {
            ...state.parentLink,
            isVerified: false,
            isLocked: false,
            verifiedAt: null,
            lockedAt: null,
          },
        })),

      setSelectedSubject: (subject) => set({ selectedSubject: subject }),

      setPendingPracticeTopic: (topic) => set({ pendingPracticeTopic: topic }),

      saveDiagnosticPlacement: (subjectId, record) =>
        set((state) => ({
          diagnosticPlacements: { ...state.diagnosticPlacements, [subjectId]: record },
        })),

      setAccessToken: (token) => set({ accessToken: token }),

      setSession: ({ accessToken, refreshToken, user }) =>
        set({
          accessToken,
          refreshToken,
          user,
          onboardingCompleted: !user.profileSetupRequired,
          aiQuotaLimit: user.isPro ? AI_DAILY_QUOTA.pro.text : AI_DAILY_QUOTA.free.text,
        }),

      setUserProfile: (profile) =>
        set((state) => ({
          user: profile,
          onboardingCompleted: profile.profileSetupRequired === undefined
            ? state.onboardingCompleted : !profile.profileSetupRequired,
          aiQuotaLimit: profile.isPro ? AI_DAILY_QUOTA.pro.text : AI_DAILY_QUOTA.free.text,
        })),

      setDashboardSummary: (summary) =>
        set((state) => ({
          dashboardSummary: summary,
          user: summary
            ? {
                ...state.user,
                fullName: summary.fullName,
                studentUid: summary.studentUid,
                grade: summary.grade,
                examGroup: summary.examGroup,
                targetScore: summary.targetScore,
                streakDays: summary.streakDays,
                totalXp: summary.totalXp,
              }
            : state.user,
        })),

      setProStatus: (isPro) =>
        set((state) => ({
          user: { ...state.user, isPro },
          aiQuotaLimit: isPro ? AI_DAILY_QUOTA.pro.text : AI_DAILY_QUOTA.free.text,
        })),

      setAiQuota: (quota) =>
        set({
          aiHintsUsedToday: quota.textUsed,
          aiQuotaLimit: quota.textLimit,
        }),

      incrementAiHintsUsed: () =>
        set((state) => ({ aiHintsUsedToday: state.aiHintsUsedToday + 1 })),

      addLocalXp: (xpDelta, streakDays) =>
        set((state) => ({
          user: {
            ...state.user,
            totalXp: state.user.totalXp + Math.max(0, xpDelta),
            streakDays: streakDays !== undefined ? streakDays : state.user.streakDays,
          },
        })),

      setOfflineContentVersion: (version) => set({ offlineContentVersion: version }),

      logout: () =>
        set({
          user: EMPTY_USER,
          onboardingCompleted: false,
          parentLink: EMPTY_PARENT_LINK,
          pendingPracticeTopic: null,
          dashboardSummary: null,
          accessToken: null,
          refreshToken: null,
          aiHintsUsedToday: 0,
          aiQuotaLimit: AI_DAILY_QUOTA.free.text,
        }),

      resetOnboarding: () =>
        set({
          user: EMPTY_USER,
          onboardingCompleted: false,
          parentLink: EMPTY_PARENT_LINK,
          selectedSubject: 'math',
          pendingPracticeTopic: null,
          diagnosticPlacements: {},
          dashboardSummary: null,
          accessToken: null,
          refreshToken: null,
          aiHintsUsedToday: 0,
          aiQuotaLimit: AI_DAILY_QUOTA.free.text,
          offlineContentVersion: null,
        }),
    }),
    {
      name: 'biliklab.app.v2',
      version: 3,
      storage: createJSONStorage(() => appStorage),
      /**
       * v2 → v3: köhnə quraşdırmalarda saxlanan demo profil və demo valideyn kilidi silinir.
       * Real hesabla daxil olmuş istifadəçinin məlumatları toxunulmaz qalır.
       */
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<AppState>;
        if (version >= 3) return state as AppState;

        const storedUser = state.user;
        const isDemoUser =
          !storedUser ||
          !storedUser.id ||
          storedUser.id.startsWith('usr_demo') ||
          storedUser.studentUid === 'BL-48291';

        return {
          ...state,
          user: isDemoUser ? EMPTY_USER : storedUser,
          parentLink: EMPTY_PARENT_LINK,
          dashboardSummary: null,
        } as AppState;
      },
      partialize: (state) => ({
        user: state.user,
        onboardingCompleted: state.onboardingCompleted,
        parentLink: state.parentLink,
        selectedSubject: state.selectedSubject,
        diagnosticPlacements: state.diagnosticPlacements,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        dashboardSummary: state.dashboardSummary,
        aiHintsUsedToday: state.aiHintsUsedToday,
        aiQuotaLimit: state.aiQuotaLimit,
        offlineContentVersion: state.offlineContentVersion,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
