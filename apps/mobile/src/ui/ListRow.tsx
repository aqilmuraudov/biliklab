import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { hitSize, radius, space } from '../theme/tokens';
import { Txt } from './Txt';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Sol ikon (lucide), 20px. */
  icon?: ReactNode;
  /** İkon dairəsinin fon rəngi (default kart boz). */
  iconBg?: string;
  /** Sağ tərəf: default `chevron` (onPress varsa), və ya istənilən element. */
  trailing?: ReactNode | 'chevron' | null;
  onPress?: () => void;
  /** Aşağıda incə ayırıcı xətt. */
  divider?: boolean;
}

export function ListRow({ title, subtitle, icon, iconBg, trailing, onPress, divider = false }: ListRowProps) {
  const { p } = useTheme();
  const showChevron = trailing === 'chevron' || (trailing === undefined && onPress);

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: hitSize + 8,
        paddingVertical: space.sm,
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: p.hairline,
      }}
    >
      {icon ? (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: radius.pill,
            backgroundColor: iconBg ?? p.card,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="callout">
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="footnote" tone="secondary">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {showChevron ? (
        <ChevronRight size={18} color={p.textTertiary} />
      ) : trailing && trailing !== 'chevron' ? (
        trailing
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      {content}
    </Pressable>
  );
}
