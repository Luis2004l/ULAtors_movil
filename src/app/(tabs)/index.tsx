import { ApiError } from '@/api/client';
import { getInterventions, Intervention } from '@/api/interventions';
import { getSensors } from '@/api/sensors';
<<<<<<< HEAD
import { getSites, Site } from '@/api/sites';

import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import SignOutMenu from '@/components/SignOutMenu';
import { useAuth } from '@/context/AuthContext';
=======
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import SignOutMenu from '@/components/SignOutMenu';
import useSites from '@/hooks/useSites';
>>>>>>> prototipo
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator, Pressable,
  RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
type InterventionWithNames = Intervention & {
  site_name?: string;
  sensor_name?: string;
};

/** Ejecuta la lógica de normalize search value. */
function normalizeSearchValue(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Renderiza el componente HomeScreen. */
export default function HomeScreen() {
<<<<<<< HEAD
  // Permite cerrar la sesión desde el menú principal.
  const { signOut } = useAuth();
  // Información cargada desde la API para construir la lista.
  const [interventions, setInterventions] = useState<InterventionWithNames[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
=======
  // Información cargada desde la API para construir la lista.
  const [interventions, setInterventions] = useState<InterventionWithNames[]>([]);
  const { sites, error: sitesError, load: loadSites } = useSites();
>>>>>>> prototipo
  const [sensorNames, setSensorNames] = useState<Map<number, string>>(new Map());
  // Estados de filtros y búsqueda.
  const [selectedSite, setSelectedSite] = useState<number | null>(null);
  const [searchText, setSearchText] = useState('');
  // Estados de carga, actualización y errores.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
<<<<<<< HEAD
  const [menuVisible, setMenuVisible] = useState(false);

=======
>>>>>>> prototipo
  // Carga simultáneamente intervenciones abiertas, centros y sensores.
  const load = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
<<<<<<< HEAD
      const [interventionResult, siteResult, sensorResult] = await Promise.all([
        getInterventions({ status: 'open', page: 1, page_size: 100 }),
        getSites({ active: true, page: 1, page_size: 100 }),
        getSensors({ page: 1, page_size: 100 }),
      ]);
      setInterventions(interventionResult.data as InterventionWithNames[]);
      setSites(siteResult.data);
=======
      const [interventionResult, sensorResult] = await Promise.all([
        getInterventions({ status: 'open', page: 1, page_size: 100 }),
        getSensors({ page: 1, page_size: 100 }),
        loadSites(),
      ]);
      setInterventions(interventionResult.data as InterventionWithNames[]);
>>>>>>> prototipo
      setSensorNames(
        new Map(sensorResult.data.map((sensor) => [sensor.id, sensor.sensor_name])),
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? errorMessage(caughtError)
          : 'No se pudieron cargar las intervenciones y sus sensores.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
<<<<<<< HEAD
  }, []);
=======
  }, [loadSites]);
>>>>>>> prototipo

  // Recarga los datos cada vez que la pantalla vuelve a estar enfocada.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Normaliza el texto y aplica filtros de centro y búsqueda.
  const normalizedSearch = normalizeSearchValue(searchText.trim());
  const visible = interventions.filter((item) => {
    if (selectedSite !== null && item.site_id !== selectedSite) return false;
    if (!normalizedSearch) return true;

    const site = sites.find((candidate) => candidate.id === item.site_id);
    const searchableValues = [
      site?.name,
      site?.code,
      site?.area,
      item.site_name,
      String(item.site_id),
      item.sensor_name,
      item.sensor_id === null ? '' : sensorNames.get(item.sensor_id),
      item.sensor_id === null ? '' : String(item.sensor_id),
    ];
    return searchableValues.some(
      (value) => value && normalizeSearchValue(value).includes(normalizedSearch),
    );
  });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor="#1A5CFF"
          />
        }
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>Mis intervenciones</Text>
          <SignOutMenu />
        </View>
        <Text style={styles.subtitle}>Pendientes de atención · {visible.length}</Text>
<<<<<<< HEAD
        <ErrorBanner message={error} />
=======
        <ErrorBanner message={error ?? sitesError} />
>>>>>>> prototipo

        <TextInput
          accessibilityLabel="Buscar por centro o sensor"
          style={styles.searchInput}
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Buscar centro o sensor"
          placeholderTextColor="#8A949F"
          returnKeyType="search"
          autoCapitalize="none"
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Pressable
            style={[styles.filter, selectedSite === null && styles.filterActive]}
            onPress={() => setSelectedSite(null)}
          >
            <Text style={[styles.filterText, selectedSite === null && styles.filterTextActive]}>
              Todos
            </Text>
          </Pressable>
          {sites.map((site) => (
            <Pressable
              key={site.id}
              style={[styles.filter, selectedSite === site.id && styles.filterActive]}
              onPress={() => setSelectedSite(site.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedSite === site.id && styles.filterTextActive,
                ]}
              >
                {site.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="large" color="#1A5CFF" style={styles.loader} />
        ) : visible.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {searchText.trim() || selectedSite !== null
                ? 'No hay intervenciones que coincidan con los filtros'
                : 'No hay intervenciones pendientes'}
            </Text>
          </View>
        ) : (
          visible.map((item) => {
            const site = sites.find((candidate) => candidate.id === item.site_id);
            const sensorName = item.sensor_name
              || (item.sensor_id === null ? undefined : sensorNames.get(item.sensor_id));
            return (
              <Pressable
                key={item.id}
                style={styles.card}
                onPress={() =>
                  router.push({
                    pathname: '/intervention/detail_intervention',
                    params: { id: String(item.id) },
                  })
                }
              >
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>
                    {item.site_name || site?.name || `Centro ${item.site_id}`}
                  </Text>
                  <Text style={styles.cardMeta}>
                    {sensorName
                      ? `${sensorName}`
                      : item.sensor_id !== null
                        ? ` ${item.sensor_id}`
                        : 'Intervención general'}
                  </Text>
                  <Text style={styles.reason}>{item.reason}</Text>
                </View>
                <Text style={styles.badge}>ABIERTO</Text>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  header: {
    height: 64,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  content: { paddingHorizontal: 22, paddingBottom: 28 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: { color: '#34383D', fontSize: 25, fontWeight: '700', flexShrink: 1 },
  subtitle: { color: '#69727C', fontSize: 14, fontWeight: '500', marginBottom: 18 },
  searchInput: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    color: '#252A30',
    fontSize: 15,
  },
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
  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { color: '#69727C', fontSize: 14 },
  card: {
    marginTop: 14,
    borderRadius: 22,
    padding: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#202B36',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  cardText: { flex: 1, paddingRight: 10 },
  cardTitle: { color: '#34383D', fontSize: 17, fontWeight: '700' },
  cardMeta: { color: '#69727C', fontSize: 13, marginTop: 5 },
  reason: { color: '#252A30', fontSize: 14, marginTop: 8 },
  badge: {
    backgroundColor: '#FEE2E2',
    color: '#B91C1C',
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 11,
    fontWeight: '700',
  },
});