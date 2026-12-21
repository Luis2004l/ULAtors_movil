
import { ApiError } from '@/api/client';
import { theme } from '@/types';
import { StyleSheet, Text, View } from 'react-native';

/** Ejecuta la lógica de error banner. */
export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

/** Ejecuta la lógica de error message. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (typeof error.detail === 'string') {
      return error.detail;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error inesperado.';
}
const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FEE2E2',
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  text: {
    color: '#991B1B',
  },
});
