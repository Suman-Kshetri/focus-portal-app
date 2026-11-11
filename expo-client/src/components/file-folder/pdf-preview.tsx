import { StyleSheet, View } from 'react-native';

/** Web uses the browser's built-in PDF viewer inline. */
export function PdfPreview({ url }: { id: string; url: string }) {
  return (
    <View style={styles.container}>
      <iframe title="PDF preview" src={url} {...({ style: styles.frame } as object)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  frame: { flex: 1, width: '100%', height: '100%', borderWidth: 0 },
});
