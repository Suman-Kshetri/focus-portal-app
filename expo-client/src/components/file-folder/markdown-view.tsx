import { useColorScheme } from 'nativewind';
import { Platform, ScrollView, Text } from 'react-native';
import { useMarkdown } from 'react-native-marked';
import { useThemeColors } from '@/lib/theme';

export const MONO_FONT = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function MarkdownView({ content }: { content: string }) {
  const colors = useThemeColors();
  const { colorScheme } = useColorScheme();
  const codeBackground = colorScheme === 'dark' ? '#1d1816' : '#f4f3f3';

  const heading = {
    color: colors.foreground,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 6,
  };

  const elements = useMarkdown(content, {
    colorScheme,
    theme: {
      colors: {
        background: colors.background,
        text: colors.foreground,
        link: '#3b82f6',
        border: colors.border,
        code: codeBackground,
      },
    },
    // Like the VS Code preview: ruled top headings and boxed code.
    styles: {
      h1: heading,
      h2: heading,
      codespan: { fontFamily: MONO_FONT, backgroundColor: codeBackground, fontStyle: 'normal' },
      codeText: { fontFamily: MONO_FONT, color: colors.foreground },
      code: { backgroundColor: codeBackground, borderRadius: 8, padding: 12 },
    },
  });

  return (
    <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
      {content.trim() ? (
        elements
      ) : (
        <Text className="text-muted-foreground">Nothing to preview.</Text>
      )}
    </ScrollView>
  );
}
