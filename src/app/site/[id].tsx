import { getSensors, type Sensor } from '@/api/sensors';
import { getSite, type Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import {
  SensorCard,
  SensorInfoModal,
  SensorPositionDiagram,
} from '@/components/SiteSensorViews';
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

export default function SiteSensorsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [site, setSite] = useState<Site | null>(null);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<Sensor | null>(null);
  const [expandedSensorGroups, setExpandedSensorGroups] = useState<
    Record<Sensor['position'], boolean>
  >({ jaula: false, ponton: false });
  const positionGroups = [
    { position: 'jaula' as const, sensors: sensors.filter((sensor) => sensor.position === 'jaula') },
    { position: 'ponton' as const, sensors: sensors.filter((sensor) => sensor.position === 'ponton') },
  ].filter((group) => group.sensors.length > 0);

  useEffect(() => {
    let active = true;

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
            <Text style={styles.headerEyebrow}>Sensores del centro:</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {site?.name || `Centro ${id}`}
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

            {site && (
              <>
                <View style={styles.listHeading}>
                  <Text style={styles.listTitle}>Sensores registrados</Text>
                  <Text style={styles.countBadge}>{sensors.length}</Text>
                </View>

                {sensors.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>Sin sensores registrados</Text>
                    <Text style={styles.emptyText}>
                      Este centro todavía no tiene sensores asociados.
                    </Text>
                  </View>
                ) : (
                  positionGroups.map((group) => {
                    const isPontoon = group.position === 'ponton';
                    return (
                      <View key={group.position} style={styles.positionGroup}>
                        <View style={styles.positionHeading}>
                          <View>
                            <Text style={styles.positionTitle}>
                              {isPontoon ? 'Pontón' : 'Jaula'}
                            </Text>
                          </View>
                        </View>
                        <SensorPositionDiagram
                          position={group.position}
                          sensors={group.sensors}
                          onSensorPress={setSelectedSensor}
                        />
                        <View style={styles.sensorAccordion}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              expandedSensorGroups[group.position]
                                ? 'Ocultar sensores'
                                : 'Desplegar sensores'
                            }
                            accessibilityState={{
                              expanded: expandedSensorGroups[group.position],
                            }}
                            onPress={() =>
                              setExpandedSensorGroups((current) => ({
                                ...current,
                                [group.position]: !current[group.position],
                              }))
                            }
                            style={styles.sensorAccordionToggle}
                          >
                            <Text style={styles.sensorAccordionTitle}>
                              {expandedSensorGroups[group.position]
                                ? 'Ocultar sensores'
                                : 'Desplegar sensores'}
                            </Text>
                            <Text style={styles.sensorAccordionCount}>
                              {group.sensors.length}
                            </Text>
                            <Ionicons
                              name={
                                expandedSensorGroups[group.position]
                                  ? 'chevron-up'
                                  : 'chevron-down'
                              }
                              size={20}
                              color="#1672CE"
                            />
                          </Pressable>
                          {expandedSensorGroups[group.position] && (
                            <View style={styles.sensorAccordionItems}>
                              {group.sensors.map((sensor, index) => (
                                <SensorCard
                                  key={sensor.id}
                                  sensor={sensor}
                                  index={index}
                                />
                              ))}
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </>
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
  headerTitleGroup: { flex: 1, marginLeft: 12 },
  headerEyebrow: { color: '#69727C', fontSize: 12, fontWeight: '600', marginBottom: 2 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  logo: { width: 132, height: 96 },
  content: { padding: 22, paddingBottom: 36 },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  listTitle: { color: '#34383D', fontSize: 18, fontWeight: '700' },
  positionGroup: {
    padding: 14,
    marginBottom: 14,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E6EC',
  },
  positionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  positionTitle: { color: '#34383D', fontSize: 16, fontWeight: '700' },
  sensorAccordion: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    backgroundColor: '#F5F9FD',
  },
  sensorAccordionToggle: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  sensorAccordionTitle: {
    flex: 1,
    color: '#1672CE',
    fontSize: 14,
    fontWeight: '700',
  },
  sensorAccordionCount: {
    minWidth: 26,
    textAlign: 'center',
    color: '#4B5560',
    fontSize: 13,
    fontWeight: '600',
  },
  sensorAccordionItems: {
    paddingHorizontal: 10,
    paddingBottom: 2,
    backgroundColor: '#F5F9FD',
    borderTopWidth: 1,
    borderTopColor: '#E9EDF1',
  },
  countBadge: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#E4F7EF',
    color: '#34383D',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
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
