import { ApiError } from '@/api/client';
import { getInterventions, Intervention } from '@/api/interventions';
import { getSensors } from '@/api/sensors';
import { getSites, Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { useAuth } from '@/context/AuthContext';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator, Modal, Pressable,
  KeyboardAvoidingView, Platform, RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type InterventionWithNames = Intervention & {
  site_name?: string;
  sensor_name?: string;
};

function normalizeSearchValue(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function HomeScreen() {
  const { signOut } = useAuth();
  const [interventions, setInterventions] = useState<InterventionWithNames[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [sensorNames, setSensorNames] = useState<Map<number, string>>(new Map());
  const [selectedSite, setSelectedSite] = useState<number | null>(null);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [interventionResult, siteResult, sensorResult] = await Promise.all([
        getInterventions({ status: 'open', page: 1, page_size: 100 }),
        getSites({ active: true, page: 1, page_size: 100 }),
        getSensors({ page: 1, page_size: 100 }),
      ]);
      setInterventions(interventionResult.data as InterventionWithNames[]);
      setSites(siteResult.data);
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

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
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setMenuVisible(false)}
            accessibilityLabel="Cerrar menú"
          />
          <View style={styles.menuPopup}>
            <Text style={styles.menuTitle}>Menú</Text>
            <Pressable
              onPress={() => {
                setMenuVisible(false);
                signOut();
              }}
              style={styles.menuItem}
              accessibilityRole="button"
            >
              <Text style={styles.menuItemText}>Cerrar sesión</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView
        style={styles.keyboardScrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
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
          <Pressable
            onPress={() => setMenuVisible(true)}
            style={styles.menuButton}
            accessibilityRole="button"
            accessibilityLabel="Abrir menú"
          >
            <Text style={styles.menuIcon}>☰</Text>
          </Pressable>
        </View>
        <Text style={styles.subtitle}>Pendientes de atención · {visible.length}</Text>
        <ErrorBanner message={error} />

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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  keyboardView: { flex: 1 },
  keyboardScrollView: { flex: 1 },
  header: {
    height: 64,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuButton: {
    borderWidth: 1.5,
    borderColor: '#1672CE',
    borderRadius: 16,
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  menuIcon: { color: '#1672CE', fontSize: 23, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(32, 43, 54, 0.28)',
  },
  menuPopup: {
    position: 'absolute',
    top: 58,
    right: 22,
    width: 220,
    borderRadius: 20,
    padding: 18,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  menuTitle: {
    color: '#34383D',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
  },
  menuItem: {
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: '#F4F7FA',
  },
  menuItemText: { color: '#1672CE', fontSize: 14, fontWeight: '700' },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 36 },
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