import { useCallback, useEffect, useState } from 'react';
import type { AiQuotaDto } from '@biliklab/shared';
import type { MascotMood } from '../../ui';
import { ApiError, api } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';

const DEFAULT_SUGGESTIONS = [
  'Kvadrat tənliyi necə həll edim?',
  'Vieta teoremini sadə dildə izah et',
  'İngilis dilində zamanları qarışdırıram',
];

export interface TutorMessage {
  id: string;
  role: 'student' | 'tutor';
  text: string;
}

export interface TutorChatState {
  messages: TutorMessage[];
  quota: AiQuotaDto | null;
  suggestions: string[];
  weakTopics: string[];
  mascotMood: MascotMood;
  /** Söhbət tarixçəsi yüklənir. */
  loadingHistory: boolean;
  /** Cavab gözlənilir. */
  sending: boolean;
  /** Gündəlik limit bitib. */
  exhausted: boolean;
  /** Son xəta (dürüst mətn). */
  error: string | null;
  send: (text: string) => Promise<void>;
  reload: () => void;
}

/**
 * Müəllim söhbəti: real `/ai/history` + `/ai/tutor` API-si.
 * Cavab gəlməsə dürüst xəta mətni qaytarılır — yerli uydurma cavab yoxdur.
 */
export function useTutorChat(accessToken: string | null): TutorChatState {
  const setAiQuota = useAppStore((state) => state.setAiQuota);

  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [quota, setQuota] = useState<AiQuotaDto | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [weakTopics, setWeakTopics] = useState<string[]>([]);
  const [lastMood, setLastMood] = useState<MascotMood>('happy');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!accessToken) {
      setLoadingHistory(false);
      return;
    }

    let active = true;
    setLoadingHistory(true);

    void Promise.allSettled([
      api.ai.history(accessToken),
      api.ai.quota(accessToken),
      api.ai.suggestions(accessToken),
    ]).then(([historyResult, quotaResult, suggestionsResult]) => {
      if (!active) return;

      if (historyResult.status === 'fulfilled') {
        const items = [...historyResult.value].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const restored: TutorMessage[] = [];
        for (const item of items) {
          restored.push({ id: `${item.id}_q`, role: 'student', text: item.userPrompt });
          restored.push({ id: `${item.id}_a`, role: 'tutor', text: item.aiResponse });
        }
        setMessages(restored);
      }

      if (quotaResult.status === 'fulfilled') {
        setQuota(quotaResult.value);
        setAiQuota(quotaResult.value);
      }

      if (suggestionsResult.status === 'fulfilled' && suggestionsResult.value.suggestions.length > 0) {
        setSuggestions(suggestionsResult.value.suggestions);
        setWeakTopics(suggestionsResult.value.weakTopics);
      } else {
        setSuggestions(DEFAULT_SUGGESTIONS);
        setWeakTopics([]);
      }

      setLoadingHistory(false);
    });

    return () => {
      active = false;
    };
  }, [accessToken, setAiQuota, reloadKey]);

  const send = useCallback(
    async (text: string) => {
      const prompt = text.trim();
      if (prompt.length < 2 || !accessToken || sending) return;

      setSending(true);
      setError(null);

      const studentId = `student_${Date.now()}`;
      setMessages((current) => [...current, { id: studentId, role: 'student', text: prompt }]);

      try {
        const response = await api.ai.tutor({ interactionType: 'concept_qa', userPrompt: prompt }, accessToken);
        setMessages((current) => [
          ...current,
          { id: `tutor_${response.id}`, role: 'tutor', text: response.response },
        ]);
        if (response.mood) {
          setLastMood(response.mood);
        }
        setQuota(response.quota);
        setAiQuota(response.quota);
        setExhausted(false);
      } catch (reason) {
        if (
          reason instanceof ApiError &&
          (reason.code === 'AI_QUOTA_EXCEEDED' || reason.code === 'PRO_REQUIRED')
        ) {
          setExhausted(true);
          setError(null);
        } else {
          setError(reason instanceof ApiError ? reason.message : 'Cavab alınmadı. Bağlantını yoxla.');
        }
      } finally {
        setSending(false);
      }
    },
    [accessToken, sending, setAiQuota]
  );

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const mascotMood: MascotMood = sending
    ? 'think'
    : exhausted
      ? 'calm'
      : error
        ? 'encourage'
        : lastMood;

  return {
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
    reload,
  };
}
