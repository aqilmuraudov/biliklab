import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { usePrefs } from '../store/usePrefs';

/** Yüngül toxunuş titrəməsi — ayarlarda söndürülə bilər. Xəta tətbiqi dayandırmır. */
export function tapFeedback(kind: 'light' | 'select' | 'success' | 'error' = 'light'): void {
  if (Platform.OS === 'web' || !usePrefs.getState().haptics) return;
  const run =
    kind === 'select'
      ? Haptics.selectionAsync()
      : kind === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : kind === 'error'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  void run.catch(() => undefined);
}
