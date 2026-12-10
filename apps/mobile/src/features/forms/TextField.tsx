import { useState } from 'react';
import type { TextInputProps } from 'react-native';
import { TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space, type as typeScale } from '../../theme/tokens';
import { IconButton, Txt } from '../../ui';

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /** Sahənin üstündəki qısa etiket. */
  label?: string;
  /** Altda qırmızı izah. `null` olduqda göstərilmir. */
  error?: string | null;
  /** Şifrə sahəsi: mətni gizlədir və göstər/gizlət düyməsi əlavə edir. */
  secure?: boolean;
}

/**
 * Tətbiqdə yeganə mətn girişi. Rənglər, radius və ölçü yalnız tokenlərdən gəlir.
 * Fokus halında çərçivə narıncı olur (1.5px).
 */
export function TextField({ label, error, secure = false, ...inputProps }: TextFieldProps) {
  const { p } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  const borderColor = error ? p.negative : focused ? p.accent : p.hairline;

  return (
    <View style={{ gap: space.xs }}>
      {label ? (
        <Txt variant="footnote" tone="secondary">
          {label}
        </Txt>
      ) : null}

      <View style={{ justifyContent: 'center' }}>
        <TextInput
          {...inputProps}
          placeholderTextColor={p.textTertiary}
          secureTextEntry={secure ? hidden : false}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
          style={[
            typeScale.body,
            {
              minHeight: 50,
              borderRadius: radius.md,
              backgroundColor: p.card,
              borderWidth: focused || error ? 1.5 : 1,
              borderColor,
              paddingHorizontal: space.md,
              paddingVertical: space.sm,
              paddingRight: secure ? 52 : space.md,
              color: p.text,
            },
          ]}
        />

        {secure ? (
          <View style={{ position: 'absolute', right: space.xxs }}>
            <IconButton
              icon={
                hidden ? (
                  <Eye size={18} color={p.textSecondary} />
                ) : (
                  <EyeOff size={18} color={p.textSecondary} />
                )
              }
              onPress={() => setHidden((current) => !current)}
              accessibilityLabel={hidden ? 'Şifrəni göstər' : 'Şifrəni gizlət'}
              tone="card"
            />
          </View>
        ) : null}
      </View>

      {error ? (
        <Txt variant="footnote" tone="negative">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

export default TextField;
