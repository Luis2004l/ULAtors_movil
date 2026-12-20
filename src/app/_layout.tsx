import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Stack } from 'expo-router';

/** Renderiza el componente RootNavigator. */
function RootNavigator() {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="intervention" />
        <Stack.Screen name="sensor/new_sensor" />
        <Stack.Screen name="site/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      
    </Stack>
  );
}

/** Renderiza el componente RootLayout. */
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
