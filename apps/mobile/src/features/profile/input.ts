import type { TextStyle } from 'react-native';
import type { Palette } from '../../theme/tokens';
import { radius, space, typeScale } from '../../ui';

/**
 * Gentle düzənində mətn sahəsi: boz kart fonu, 48 yüksəklik, yumşaq künc.
 * Xam rəng/font ölçüsü yoxdur — yalnız tokenlər və tipografik şkala.
 */
export function inputStyle(p: Palette): TextStyle {
  return {
    ...typeScale.body,
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: p.card,
    color: p.text,
    paddingHorizontal: space.md,
  };
}
