import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space, withAlpha } from '../theme/tokens';
import { Mascot } from './Mascot';
import type { MascotMood } from './Mascot';
import { Txt } from './Txt';

export interface TusiSaysProps {
  /** Tusi-nin dediyi qısa cümlə (1-3 sətir). */
  message: string;
  /** Alt sətirdəki ad (default: TUSİ). */
  eyebrow?: string;
  mood?: MascotMood;
  /** Avatarın ölçüsü — ekranın hero hissəsində 76, kart içində 56. */
  size?: number;
  tone?: 'card' | 'accent' | 'surface';
  /** Balonun altındaki kiçik hərəkət düyməsi. */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * Tusi + nitq balonu. Maskotun tətbiqdə əsas rolu budur: hər ekranda
 * kontekstli bir cümlə deyir, dekorasiya deyil.
 */
export function TusiSays({
  message,
  eyebrow = 'TUSİ',
  mood = 'happy',
  size = 64,
  tone = 'card',
  actionLabel,
  onAction,
  style,
  children,
}: TusiSaysProps) {
  const { p } = useTheme();

  const bg = { card: p.card, accent: p.accentSoft, surface: p.surface }[tone];
  const messageColor = tone === 'accent' ? p.text : p.textSecondary;

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }, style]}>
      <View style={{ width: size, alignItems: 'center' }}>
        <Mascot mood={mood} size={size} />
      </View>

      <View style={{ flex: 1, paddingTop: space.xs }}>
        <View
          style={{
            backgroundColor: bg,
            borderRadius: radius.lg,
            paddingHorizontal: space.md,
            paddingVertical: space.sm,
            borderWidth: tone === 'surface' ? 1 : 0,
            borderColor: p.hairline,
            gap: 2,
          }}
        >
          {/* Balonun quyruğu */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -5,
              top: 16,
              width: 14,
              height: 14,
              borderRadius: 4,
              backgroundColor: bg,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <Txt variant="caption" tone="accent">
            {eyebrow}
          </Txt>
          <Txt variant="body" color={messageColor}>
            {message}
          </Txt>

          {children}

          {actionLabel && onAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              onPress={onAction}
              hitSlop={8}
              style={({ pressed }) => ({
                alignSelf: 'flex-start',
                marginTop: space.xxs,
                paddingVertical: 4,
                paddingHorizontal: space.xs,
                marginLeft: -space.xs,
                borderRadius: radius.sm,
                backgroundColor: pressed ? withAlpha(p.accent, 0.12) : 'transparent',
              })}
            >
              <Txt variant="callout" tone="accent">
                {actionLabel}
              </Txt>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
