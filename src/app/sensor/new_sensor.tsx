import { ApiError } from '@/api/client';
import { createSensor } from '@/api/sensors';
import { getSites, Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SensorScreen() {
  const params = useLocalSearchParams<{ siteId?: string }>();
  const initialSiteId = params.siteId ? Number(params.siteId) : null;
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(initialSiteId);
  const [name, setName] = useState('');
  const [position, setPosition] = useState<'jaula' | 'ponton'>('jaula');
  const [depth, setDepth] = useState('');
  const [oxygenMin, setOxygenMin] = useState('');
  const [oxygenMax, setOxygenMax] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await getSites({ active: true, page: 1, page_size: 100 });
        setSites(result.data);
        if (initialSiteId === null && result.data[0]) {
          setSelectedSiteId(result.data[0].id);
        }
      } catch (caughtError) {
        setError(
          caughtError instanceof ApiError
            ? errorMessage(caughtError)
            : 'No se pudieron cargar los centros.',
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [initialSiteId]);

  const submit = async () => {
    setError(null);
    if (!selectedSiteId) {
      setError('Selecciona un centro.');
      return;
    }
    if (!name.trim()) {
      setError('Escribe un nombre para el sensor.');
      return;
    }
    const depthValue = Number(depth);
    const minValue = Number(oxygenMin);
    const maxValue = Number(oxygenMax);
    if (!Number.isFinite(depthValue) || depthValue < 0) {
      setError('La profundidad no es válida.');
      return;
    }
    if (!Number.isFinite(minValue) || !Number.isFinite(maxValue) || minValue >= maxValue) {
      setError('El rango de oxígeno debe tener un mínimo menor que el máximo.');
      return;
    }

    setSubmitting(true);
    try {
      await createSensor({
        site_id: selectedSiteId,
        sensor_name: name.trim(),
        position,
        depth: depthValue,
        oxygen_min: minValue,
        oxygen_max: maxValue,
      });
      router.replace('/(tabs)/centro');
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.status === 400
            ? 'El rango de oxígeno no es válido.'
            : errorMessage(caughtError)
          : 'No se pudo registrar el sensor.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSite = sites.find((site) => site.id === selectedSiteId);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Nuevo sensor</Text>
        <Text style={styles.subtitle}>Centro: {selectedSite?.name || 'Selecciona uno'}</Text>
        <ErrorBanner message={error} />

        {loading ? (
          <ActivityIndicator size="large" color="#1A5CFF" style={styles.loader} />
        ) : (
          <>
            <View style={styles.formCard}>
              {sites.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {sites.map((site) => (
                    <Pressable
                      key={site.id}
                      style={[styles.filter, selectedSiteId === site.id && styles.filterActive]}
                      onPress={() => setSelectedSiteId(site.id)}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          selectedSiteId === site.id && styles.filterTextActive,
                        ]}
                      >
                        {site.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}

              <Text style={styles.label}>NOMBRE DEL SENSOR</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ej. Jaula 105 - O₂"
                placeholderTextColor="#8A929B"
              />

              <Text style={styles.label}>POSICIÓN</Text>
              <View style={styles.positionRow}>
                {(['jaula', 'ponton'] as const).map((option) => (
                  <Pressable
                    key={option}
                    style={[styles.position, position === option && styles.positionActive]}
                    onPress={() => setPosition(option)}
                  >
                    <Text
                      style={[
                        styles.positionText,
                        position === option && styles.positionTextActive,
                      ]}
                    >
                      {option === 'jaula' ? 'Jaula' : 'Pontón'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>PROFUNDIDAD (M)</Text>
              <TextInput
                style={styles.input}
                value={depth}
                onChangeText={setDepth}
                keyboardType="decimal-pad"
                placeholder="10"
                placeholderTextColor="#8A929B"
              />

              <View style={styles.rangeRow}>
                <View style={styles.rangeField}>
                  <Text style={styles.label}>OXÍGENO MÍNIMO</Text>
                  <TextInput
                    style={styles.input}
                    value={oxygenMin}
                    onChangeText={setOxygenMin}
                    keyboardType="decimal-pad"
                    placeholder="5.0"
                    placeholderTextColor="#8A929B"
                  />
                </View>
                <View style={styles.rangeField}>
                  <Text style={styles.label}>OXÍGENO MÁXIMO</Text>
                  <TextInput
                    style={styles.input}
                    value={oxygenMax}
                    onChangeText={setOxygenMax}
                    keyboardType="decimal-pad"
                    placeholder="12.0"
                    placeholderTextColor="#8A929B"
                  />
                </View>
              </View>

              <Pressable
                style={[styles.button, submitting && styles.buttonDisabled]}
                onPress={submit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>Registrar sensor</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  content: { paddingHorizontal: 22, paddingBottom: 28 },
  title: { color: '#34383D', fontSize: 25, fontWeight: '700', marginTop: 14 },
  subtitle: { color: '#69727C', fontSize: 14, marginTop: 4, marginBottom: 16 },
  formCard: {
    marginTop: 12,
    padding: 20,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  loader: { marginTop: 40 },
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
  label: {
    color: '#69727C',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 7,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 14,
    backgroundColor: '#F0F3F7',
    color: '#171B20',
    paddingHorizontal: 14,
    fontSize: 16,
  },
  positionRow: { flexDirection: 'row', gap: 10 },
  position: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#F0F3F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionActive: { backgroundColor: '#1672CE' },
  positionText: { color: '#4B5560', fontWeight: '600', fontSize: 14 },
  positionTextActive: { color: '#FFFFFF' },
  rangeRow: { flexDirection: 'row', gap: 10 },
  rangeField: { flex: 1 },
  button: {
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
