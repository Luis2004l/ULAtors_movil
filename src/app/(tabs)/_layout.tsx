import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Tabs } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
/** Renderiza el componente TabsLayout. */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1672CE',
        tabBarInactiveTintColor: '#69727C',
        tabBarButton: ({ ref: _ref, ...props }) => (
          <TouchableOpacity {...props} activeOpacity={1} />
        ),
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingBottom: 8 + insets.bottom,
          borderTopColor: '#E1E6EC',
          backgroundColor: '#F4F7FA',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
     <Tabs.Screen
  name="index"
  options={{
    title: 'Intervenciones',
    tabBarIcon: ({ color, size }) => (
      <Ionicons name="menu" color={color} size={size} />
    ),
  }}
/>
<Tabs.Screen
  name="centro"
  options={{
    title: 'Centros',
    tabBarIcon: ({ color, size }) => (
      <Ionicons name="location-outline" color={color} size={size} />
    ),
  }}
/>
    </Tabs>
  );
}