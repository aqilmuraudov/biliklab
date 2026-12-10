import type { LucideIcon } from 'lucide-react-native';
import { Languages, PenLine, Sigma } from 'lucide-react-native';
import type { SubjectId } from '@biliklab/shared';

/** Hər fənnin ikonu — bütün ekranlarda eyni. */
export const SUBJECT_ICON: Record<SubjectId, LucideIcon> = {
  math: Sigma,
  az_lang: PenLine,
  english: Languages,
};
