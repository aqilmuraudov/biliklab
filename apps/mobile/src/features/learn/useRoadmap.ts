import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { SubjectId, UnitWithTopics } from '@biliklab/shared';
import { ApiError, api } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';

const NETWORK_MESSAGE = 'İnternet bağlantısını yoxla və yenidən cəhd et.';

export interface RoadmapResult {
  units: UnitWithTopics[];
  error: string | null;
  loading: boolean;
  reload: () => void;
}

/**
 * Seçilmiş fənn üzrə real tədris xəritəsini yükləyir.
 * Ekrana qayıdanda avtomatik yenilənir (dərs bitəndən sonra vəziyyət dəyişir).
 */
export function useRoadmap(subject: SubjectId): RoadmapResult {
  const accessToken = useAppStore((state) => state.accessToken);

  const [units, setUnits] = useState<UnitWithTopics[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const roadmap = await api.curriculum.roadmap(subject, accessToken);
      setUnits(roadmap);
      setError(null);
    } catch (e) {
      setUnits([]);
      setError(e instanceof ApiError ? e.message : NETWORK_MESSAGE);
    } finally {
      setLoading(false);
    }
  }, [subject, accessToken]);

  // Fənn dəyişəndə köhnə fənnin mövzuları bir an da olsa görünməsin.
  useEffect(() => {
    setUnits([]);
    setError(null);
    setLoading(true);
  }, [subject]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return {
    units,
    error,
    loading,
    reload: () => {
      void load();
    },
  };
}
