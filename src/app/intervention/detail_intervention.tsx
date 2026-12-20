import { ApiError } from '@/api/client';
import { getInterventions, Intervention } from '@/api/interventions';
import { getSensor, Sensor } from '@/api/sensors';
import { getSite, Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type InterventionDetails = Intervention & {
  opened_by_name?: string;
};

const SENSOR_STATUS: Record<Sensor['status'] | 'disconnected', [string, string, string]> = {
  ok: ['En línea', '#DCFCE7', '#15803D'],
  out_of_range: ['Fuera de rango', '#FEF3C7', '#B45309'],
  no_data: ['Sin datos', '#FCE7EF', '#BE185D'],
  disconnected: ['Desconectado', '#FEE2E2', '#B91C1C'],
};

/** Formatea el valor recibido para mostrarlo en la interfaz. */
function formatOpenedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** Obtiene los datos necesarios para intervention label. */
function getInterventionLabel(id: string) {
  return /^\d+$/.test(id) ? `INT-${id.padStart(3, '0')}` : id;
}

/** Renderiza el componente InterventionDetailScreen. */
export default function InterventionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [intervention, setIntervention] = useState<InterventionDetails | null>(null);
  const [site, setSite] = useState<Site | null>(null);
  const [sensor, setSensor] = useState<Sensor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    /** Ejecuta la lógica de load. */
    const load = async () => {
      setLoading(true);
      setError(null);
      setIntervention(null);
      setSite(null);
      setSensor(null);

      try {
        const result = await getInterventions({
          status: 'open',
          page: 1,
          page_size: 100,
        });
        const found = (result.data as InterventionDetails[]).find(
          (item) => String(item.id) === String(id),
        );

        if (!active) return;
        if (!found) {
          setError('La intervención no está disponible o ya fue cerrada.');
          return;
        }

        setIntervention(found);
        const lookupErrors: string[] = [];
        const [siteResult, sensorResult] = await Promise.allSettled([
          getSite(found.site_id),
          found.sensor_id === null ? Promise.resolve(null) : getSensor(found.sensor_id),
        ]);

        if (!active) return;
        if (siteResult.status === 'fulfilled') {
          setSite(siteResult.value);
        } else {
          lookupErrors.push('No se pudieron cargar los datos del centro.');
        }
        if (sensorResult.status === 'fulfilled') {
          setSensor(sensorResult.value);
        } else {
          lookupErrors.push('No se pudieron cargar los datos del sensor.');
        }
        if (lookupErrors.length) setError(lookupErrors.join(' '));
      } catch (caughtError) {
        if (!active) return;
        setError(
          caughtError instanceof ApiError
            ? errorMessage(caughtError)
            : 'No se pudo cargar la intervención.',
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const sensorStatus = sensor
    ? SENSOR_STATUS[sensor.transmitting ? sensor.status : 'disconnected']
    : null;
  const sensorLocation = sensor
    ? `${sensor.sensor_name} · ${site?.area || (sensor.position === 'ponton' ? 'Pontón' : 'Jaula')} · ${sensor.depth} m`
    : intervention?.sensor_id
      ? `Sensor ${intervention.sensor_id}`
      : 'Intervención general';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={() => router.back()}
            style={styles.headerButton}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Intervención #{getInterventionLabel(String(id))}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#0D5FE8" style={styles.loader} />
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <ErrorBanner message={error} />

            {intervention && (
              <>
                <View style={styles.card}>
                  <View style={styles.cardHeading}>
                    <Text style={styles.siteName}>
                      {site?.name || `Centro ${intervention.site_id}`}
                    </Text>
                    {sensorStatus && (
                      <View style={[styles.statusBadge, { backgroundColor: sensorStatus[1] }]}>
                        <View style={[styles.statusDot, { backgroundColor: sensorStatus[2] }]} />
                        <Text style={[styles.statusText, { color: sensorStatus[2] }]}>
                          {sensorStatus[0]}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Sensor</Text>
                    <Text style={styles.detailValue}>{sensorLocation}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Motivo</Text>
                    <Text style={styles.detailValue}>{intervention.reason}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Abrió</Text>
                    <Text style={styles.detailValue}>
                      Usuario {intervention.opened_by_name || intervention.opened_by}
                    </Text>
                    <Text style={styles.detailMeta}>
                      {formatOpenedAt(intervention.opened_at)}
                    </Text>
                  </View>

                  <View style={styles.quickActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Ver sensores del centro ${site?.name || `Centro ${intervention.site_id}`}`}
                      onPress={() =>
                        router.push({
                          pathname: '/site/[id]',
                          params: { id: String(site?.id ?? intervention.site_id) },
                        })
                      }
                      style={styles.quickAction}
                    >
                      <Text style={styles.quickActionText}>Ver sensores</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        router.replace({
                          pathname: '/intervention/close_intervention/[id]',
                          params: { id: String(intervention.id) },
                        })
                      }
                      style={styles.closeButton}
                    >
                      <Text style={styles.closeButtonText}>Registrar cierre</Text>
                    </Pressable>
                  </View>
                </View>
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
  screen: {
    flex: 1,
    backgroundColor: '#F4F7FA',
  },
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
  backText: {
    color: '#1672CE',
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
  },
  headerTitle: {
    flex: 1,
    color: '#34383D',
    fontSize: 23,
    fontWeight: '700',
    marginLeft: 12,
  },
  loader: { marginTop: 80 },
  content: { padding: 22, paddingBottom: 36 },
  card: {
    padding: 20,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  siteName: { flex: 1, color: '#34383D', fontSize: 21, fontWeight: '700' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 7,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailRow: {
    padding: 16,
    marginTop: 12,
    borderRadius: 18,
    backgroundColor: '#F0F3F7',
  },
  detailLabel: { color: '#69727C', fontSize: 15, marginBottom: 8 },
  detailValue: { color: '#171B20', fontSize: 17, fontWeight: '600' },
  detailMeta: { color: '#69727C', fontSize: 13, marginTop: 6 },
  quickActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  quickAction: {
    flex: 1,
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  quickActionText: { color: '#1672CE', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  closeButton: {
    flex: 1,
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  closeButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
});