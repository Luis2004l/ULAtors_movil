import { ApiError } from '@/api/client';
import { getInterventions, Intervention } from '@/api/interventions';
import { getSites, Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { useAuth } from '@/context/AuthContext';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator, Pressable,
  RefreshControl, ScrollView,
  StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type InterventionWithNames = Intervention & {
  site_name?: string;
  sensor_name?: string;
};

export default function HomeScreen() {
  const { signOut } = useAuth();
  const [interventions, setInterventions] = useState<InterventionWithNames[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSite, setSelectedSite] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [interventionResult, siteResult] = await Promise.all([
        getInterventions({ status: 'open', page: 1, page_size: 100 }),
        getSites({ active: true, page: 1, page_size: 100 }),
      ]);
      setInterventions(interventionResult.data as InterventionWithNames[]);
      setSites(siteResult.data);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? errorMessage(caughtError)
          : 'No se pudieron cargar las intervenciones.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const visible = selectedSite
    ? interventions.filter((item) => item.site_id === selectedSite)
    : interventions;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={signOut} style={styles.logout}>
          <Text style={styles.logoutText}>Salir</Text>
        </Pressable>
      </View>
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
        <Text style={styles.title}>Mis intervenciones</Text>
        <Text style={styles.subtitle}>Pendientes de atención · {visible.length}</Text>
        <ErrorBanner message={error} />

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
            <Text style={styles.emptyText}>No hay intervenciones pendientes</Text>
          </View>
        ) : (
          visible.map((item) => {
            const site = sites.find((candidate) => candidate.id === item.site_id);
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
                    {item.sensor_name
                      ? `Sensor ${item.sensor_name}`
                      : item.sensor_id
                        ? `Sensor ${item.sensor_id}`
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
  logout: {
    borderWidth: 1.5,
    borderColor: '#1672CE',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  logoutText: { color: '#1672CE', fontWeight: '700', fontSize: 14 },
  content: { paddingHorizontal: 22, paddingBottom: 28 },
  title: { color: '#34383D', fontSize: 25, fontWeight: '700', marginBottom: 4 },
  subtitle: { color: '#69727C', fontSize: 14, fontWeight: '500', marginBottom: 18 },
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