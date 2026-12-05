import { ApiError } from '@/api/client';
import { getSite, getSites, Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STATUS_LABELS = {
  ok: ['En línea', '#DCFCE7', '#15803D'],
  out_of_range: ['Fuera de rango', '#FEF3C7', '#B45309'],
  no_data: ['Sin datos', '#FCE7EF', '#BE185D'],
} as const;

export default function CenterScreen() {
  const [sites, setSites] = useState<Site[]>([]);
  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await getSites({ active: true, page: 1, page_size: 100 });
        setSites(result.data);
        if (result.data[0]) setSite(await getSite(result.data[0].id));
      } catch (caughtError) {
        setError(
          caughtError instanceof ApiError
            ? errorMessage(caughtError)
            : 'No se pudo cargar el centro.',
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selectSite = async (siteId: number) => {
    setLoading(true);
    setError(null);
    try {
      setSite(await getSite(siteId));
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? errorMessage(caughtError)
          : 'No se pudo cargar el centro.',
      );
    } finally {
      setLoading(false);
    }
  };

  const sensors = site?.sensors || [];
  const online = sensors.filter((sensor) => sensor.status === 'ok').length;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>ULAtorts</Text>
        <Text style={styles.title}>Centro</Text>
        <ErrorBanner message={error} />

        {sites.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {sites.map((item) => (
              <Pressable
                key={item.id}
                style={[styles.filter, site?.id === item.id && styles.filterActive]}
                onPress={() => selectSite(item.id)}
              >
                <Text
                  style={[
                    styles.filterText,
                    site?.id === item.id && styles.filterTextActive,
                  ]}
                >
                  {item.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {loading ? (
          <ActivityIndicator size="large" color="#1A5CFF" style={styles.loader} />
        ) : site ? (
          <>
            <Text style={styles.siteName}>{site.name}</Text>
            <Text style={styles.subtitle}>{site.area}</Text>
            <View style={styles.banner}>
              <Text style={styles.bannerCount}>{sensors.length} sensores registrados</Text>
              <Text style={styles.bannerOnline}>{online} en línea</Text>
            </View>
            {sensors.map((sensor) => {
              const status = STATUS_LABELS[sensor.status];
              return (
                <View key={sensor.id} style={[styles.sensor, { borderColor: status[1] }]}>
                  <View>
                    <Text style={styles.sensorName}>{sensor.sensor_name}</Text>
                    <Text style={styles.sensorMeta}>
                      {sensor.depth} m · {sensor.position}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.status,
                      { backgroundColor: status[1], color: status[2] },
                    ]}
                  >
                    {status[0]}
                  </Text>
                </View>
              );

            })}

          </>
        ) : null}
        <Pressable
          style={styles.button}
          onPress={() => router.push('/sensor/new_sensor')}
        >
          <Text style={styles.buttonText}>Registrar Nuevo Sensor</Text>
        </Pressable>
    
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  content: { paddingHorizontal: 22, paddingBottom: 28 },
  brand: { color: '#69727C', fontSize: 14, fontWeight: '600', marginTop: 14 },
  title: { color: '#34383D', fontSize: 25, fontWeight: '700', marginTop: 6, marginBottom: 16 },
  filter: {
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 9,
    backgroundColor: '#FFFFFF',
  },
  filterActive: { backgroundColor: '#1672CE', borderColor: '#1672CE' },
  filterText: { color: '#4B5560', fontSize: 13, fontWeight: '600' },
  filterTextActive: { color: '#FFFFFF' },
  loader: { marginTop: 40 },
  siteName: { color: '#34383D', fontSize: 21, fontWeight: '700', marginTop: 20 },
  subtitle: { color: '#69727C', fontSize: 14, marginTop: 3, marginBottom: 14 },
  banner: {
    backgroundColor: '#F0F3F7',
    borderRadius: 18,
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 10,
  },
  bannerCount: { color: '#69727C', fontSize: 14 },
  bannerOnline: { color: '#1672CE', fontSize: 20, fontWeight: '700', marginTop: 3 },
  sensor: {
    borderRadius: 18,
    padding: 16,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  sensorName: { color: '#34383D', fontSize: 16, fontWeight: '700' },
  sensorMeta: { color: '#69727C', fontSize: 13, marginTop: 4 },
  status: {
    overflow: 'hidden',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
  },
  button: {
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    paddingHorizontal: 16,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
