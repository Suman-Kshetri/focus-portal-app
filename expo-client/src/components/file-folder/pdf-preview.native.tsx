import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Pdf from 'react-native-pdf';
import { useThemeColors } from '@/lib/theme';

/** Renders a PDF with native scrolling, zooming, and text selection. */
export function PdfPreview({ id, url }: { id: string; url: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const colors = useThemeColors();

  useEffect(() => {
    setState('loading');
    setError(null);
  }, [url]);

  return (
    <View style={styles.container}>
      <Pdf
        source={{ uri: url, cache: true, cacheFileName: `${id}.pdf` }}
        style={styles.fill}
        fitPolicy={0}
        minScale={1}
        maxScale={5}
        trustAllCerts={false}
        enableAnnotationRendering
        enableDoubleTapZoom
        enableTextSelection
        onLoadComplete={() => setState('ready')}
        onError={(e: unknown) => {
          const message =
            e instanceof Error
              ? e.message
              : typeof e === 'object' && e && 'message' in e
                ? String((e as { message?: unknown }).message)
                : String(e);
          console.error('PDF load failed', message, e);
          setError(message || 'Unknown error');
          setState('failed');
        }}
        renderActivityIndicator={() => (
          <View style={styles.indicator}>
            <ActivityIndicator color={colors.foreground} />
          </View>
        )}
      />
      {state === 'failed' && (
        <View style={[styles.overlay, { backgroundColor: colors.background }]}>
          <Text style={[styles.message, { color: colors.foreground }]}>
            Could not load this PDF.
          </Text>
          {__DEV__ && error ? (
            <Text style={[styles.detail, { color: colors.mutedForeground }]}>{error}</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => void Linking.openURL(url)}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
            <Text style={[styles.linkText, { color: colors.foreground }]}>Open in browser</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fill: { flex: 1 },
  indicator: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  message: { fontSize: 15 },
  detail: { marginTop: 8, fontSize: 12, textAlign: 'center' },
  link: {
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#8884',
  },
  linkText: { fontSize: 14 },
  pressed: { opacity: 0.7 },
});
