import { Stack } from 'expo-router';

export default function InterventionLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="detail_intervention" />
      <Stack.Screen name="close_intervention/[id]" />
    </Stack>
  );
}