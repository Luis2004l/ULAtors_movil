import { getSensors, type Sensor } from '@/api/sensors';
import { getSite, type Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import {
  SensorInfoModal,
  SensorPositionDiagram,
  SensorGroupAccordion,
} from '@/components/SiteSensorViews';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Obtiene los datos necesarios para all site sensors. */
async function getAllSiteSensors(siteId: number) {
  const pageSize = 100;
  const firstPage = await getSensors({
    site_id: siteId,
    page: 1,
    page_size: pageSize,
  });
  const sensors = [...firstPage.data];
  const totalCount = firstPage.meta.totalCount;

  for (let page = 2; sensors.length < totalCount; page += 1) {
    const result = await getSensors({
      site_id: siteId,
      page,
      page_size: pageSize,
    });
    if (result.data.length === 0) {
      throw new Error('No fue posible cargar todos los sensores del centro.');
    }
    sensors.push(...result.data);
  }

  return sensors;
}

/** Renderiza el componente SiteSensorsScreen. */
export default function SiteSensorsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [site, setSite] = useState<Site | null>(null);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<Sensor | null>(null);

  const positionGroups = [
    { position: 'jaula' as const, sensors: sensors.filter((sensor) => sensor.position === 'jaula') },
    { position: 'ponton' as const, sensors: sensors.filter((sensor) => sensor.position === 'ponton') },
  ].filter((group) => group.sensors.length > 0);

  useEffect(() => {
    let active = true;

    /** Ejecuta la lógica de load. */
    const load = async () => {
      const siteId = Number(id);
      setLoading(true);
      setError(null);
      setSite(null);
      setSensors([]);

      if (!Number.isInteger(siteId) || siteId <= 0) {
        setError('El centro solicitado no es válido.');
        setLoading(false);
        return;
      }

      try {
        const [siteResult, sensorResults] = await Promise.all([
          getSite(siteId),
          getAllSiteSensors(siteId),
        ]);
        if (!active) return;
        setSite(siteResult);
        setSensors(sensorResults);
      } catch (caughtError) {
        if (!active) return;
        setError(errorMessage(caughtError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.screen}>
        <SensorInfoModal
          sensor={selectedSensor}
          onClose={() => setSelectedSensor(null)}
        />
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver al mapa"
            onPress={() => router.back()}
            style={styles.headerButton}
          >
            <Ionicons name="chevron-back" size={23} color="#1672CE" />
          </Pressable>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Sensores del centro:
            </Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {site?.name || `Centro ${id}`}{selectedSensor ? ` - ${selectedSensor.sensor_name}` : ''}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <Image
              source={require('../../../assets/images/ulatorts-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="ULAtorts"
            />
            <ActivityIndicator size="large" color="#1672CE" />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <ErrorBanner message={error} />

            {sensors.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Sin sensores registrados</Text>
                <Text style={styles.emptyText}>
                  Este centro todavía no tiene sensores asociados.
                </Text>
              </View>
            ) : (
              positionGroups.map((group) => {
                return (
                  <View key={group.position} style={styles.positionGroup}>
                    <SensorPositionDiagram
                      position={group.position}
                      sensors={group.sensors}
                      onSensorPress={setSelectedSensor}
                    />
                    <SensorGroupAccordion sensors={group.sensors} />
                  </View>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F7FA' },
  screen: { flex: 1, backgroundColor: '#F4F7FA' },
  header: {
    minHeight: 112,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  headerButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8EF',
    shadowColor: '#202B36',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  headerTitle: {
    color: '#34383D',
    fontSize: 23,
    fontWeight: '700',
  },
  headerTitleGroup: { flex: 1, marginLeft: 12, flexDirection: 'column' },
  headerEyebrow: { color: '#69727C', fontSize: 12, fontWeight: '600', marginBottom: 2 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  logo: { width: 132, height: 96 },
  content: { padding: 22, paddingBottom: 36 },
  positionGroup: {
    padding: 14,
    marginBottom: 14,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E6EC',
  },
  emptyCard: {
    padding: 20,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  emptyTitle: { color: '#34383D', fontSize: 16, fontWeight: '700' },
  emptyText: { color: '#69727C', fontSize: 14, marginTop: 6, textAlign: 'center' },
});
