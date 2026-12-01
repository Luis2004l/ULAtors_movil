
import { ApiError } from '@/api/client';

import { StyleSheet, Text, View } from 'react-native';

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
const theme = {
  colors: {
    primary: '#2563EB',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    text: '#0F172A',
    muted: '#64748B',
    border: '#CBD5E1',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
  },
  radius: 12,
};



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
