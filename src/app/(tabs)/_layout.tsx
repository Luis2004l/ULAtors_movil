import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1672CE',
        tabBarInactiveTintColor: '#69727C',
        tabBarStyle: {
          height: 68,
          paddingTop: 6,
          paddingBottom: 8,
          borderTopColor: '#E1E6EC',
          backgroundColor: '#F4F7FA',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Pendientes' }} />
      <Tabs.Screen name="centro" options={{ title: 'Centro' }} />
      <Tabs.Screen name="sensor" options={{ title: 'Sensor' }} />
    </Tabs>
  );
}
