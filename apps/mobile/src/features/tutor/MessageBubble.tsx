import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { FormattedText } from '../../components/FormattedText';
import type { TutorMessage } from './useTutorChat';

/** Söhbət balonu: şagird narıncı tonlu, müəllim boz kart. */
export function MessageBubble({ message }: { message: TutorMessage }) {
  const { p } = useTheme();
  const isStudent = message.role === 'student';

  return (
    <View
      style={{
        alignSelf: isStudent ? 'flex-end' : 'flex-start',
        maxWidth: '88%',
        backgroundColor: isStudent ? p.accentSoft : p.card,
        borderRadius: radius.md,
        borderBottomRightRadius: isStudent ? radius.sm : radius.md,
        borderBottomLeftRadius: isStudent ? radius.md : radius.sm,
        paddingHorizontal: space.md,
        paddingVertical: space.sm,
        gap: space.xxs,
      }}
    >
      <FormattedText text={message.text} variant="body" />
    </View>
  );
}

export default MessageBubble;
