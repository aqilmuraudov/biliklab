import type { ComponentProps } from 'react';
import type { Link } from 'expo-router';

/**
 * Router hədləri (typed routes) yalnız `expo start` işləyəndə generasiya olunur.
 * Bu tək yerə yığılmış köməkçi həmin generasiya olmadan da marşrut mətnlərini təhlükəsiz ötürür.
 */
export type AppHref = ComponentProps<typeof Link>['href'];

export function route(path: string): AppHref {
  return path as unknown as AppHref;
}

export const ROUTES = {
  login: route('/(auth)/login'),
  register: route('/(auth)/register'),
  /** Google OAuth deep link qayıdışı: `biliklab://auth-callback?code=...`. */
  authCallback: route('/auth-callback'),
  onboarding: route('/(onboarding)'),
  today: route('/(tabs)'),
  learn: route('/(tabs)/learn'),
  practice: route('/practice'),
  profile: route('/(tabs)/profile'),
  profileSetup: route('/profile-setup'),
  profileEdit: route('/profile-edit'),
  settings: route('/settings'),
  progress: route('/(tabs)/progress'),
  diagnostic: route('/diagnostic'),
  tutor: route('/tutor'),
  notebook: route('/notebook'),
  speaking: route('/speaking'),
  mathBoard: route('/math-board'),
  exam: (examId: string): AppHref => route(`/exam/${encodeURIComponent(examId)}`),
  lesson: (topicId: string): AppHref => route(`/lesson/${encodeURIComponent(topicId)}`),
};
