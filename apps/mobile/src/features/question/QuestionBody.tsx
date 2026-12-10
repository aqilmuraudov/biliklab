import { Image, View } from 'react-native';
import { radius, space } from '../../theme/tokens';
import { FormattedText } from '../../components/FormattedText';

export interface QuestionBodyProps {
  /** Sual mətni (markdown/LaTeX dəstəklənir). */
  promptMarkdown: string;
  /** Suala aid şəkil ünvanı (varsa). */
  imageUrl?: string | null;
}

/** Sual gövdəsi: 16/24 mətn, altında (varsa) şəkil. */
export function QuestionBody({ promptMarkdown, imageUrl }: QuestionBodyProps) {
  return (
    <View style={{ gap: space.md }}>
      <FormattedText text={promptMarkdown} variant="body" />
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          accessible
          accessibilityLabel="Suala aid şəkil"
          resizeMode="contain"
          style={{ width: '100%', height: 180, borderRadius: radius.md }}
        />
      ) : null}
    </View>
  );
}

export default QuestionBody;
