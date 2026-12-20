import { ApiError } from '@/api/client';
import { createSensor } from '@/api/sensors';
import { getSites, Site } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Renderiza el componente SensorScreen. */
export default function SensorScreen() {
  const params = useLocalSearchParams<{ siteId?: string; siteName?: string }>();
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
  const [confirmationVisible, setConfirmationVisible] = useState(false);

  useEffect(() => {
    /** Ejecuta la lógica de load. */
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

  /** Obtiene los datos necesarios para sensor input. */
  const getSensorInput = () => {
    setError(null);
    if (!selectedSiteId) {
      setError('Selecciona un centro.');
      return null;
    }
    if (!name.trim()) {
      setError('Escribe un nombre para el sensor.');
      return null;
    }
    const parseDecimalField = (value: string): number | null => {
      const normalizedValue = value.trim().replace(',', '.');
      if (normalizedValue === '') return null;
      const parsedValue = Number(normalizedValue);
      return Number.isFinite(parsedValue) ? parsedValue : null;
    };

    const depthValue = parseDecimalField(depth);
    if (depthValue === null || depthValue < 0) {
      setError('La profundidad debe ser un número válido mayor o igual a 0 (usa coma o punto para los decimales).');
      return null;
    }
    const minValue = parseDecimalField(oxygenMin);
    const maxValue = parseDecimalField(oxygenMax);
    if (minValue === null || maxValue === null) {
      setError('El mínimo y el máximo de oxígeno deben ser números válidos (usa coma o punto para los decimales).');
      return null;
    }
    if (minValue >= maxValue) {
      setError('El rango de oxígeno debe tener un mínimo menor que el máximo.');
      return null;
    }

    return {
      site_id: selectedSiteId,
      sensor_name: name.trim(),
      position,
      depth: depthValue,
      oxygen_min: minValue,
      oxygen_max: maxValue,
    };
  };

  /** Ejecuta la operación de request confirmation. */
  const requestConfirmation = () => {
    if (getSensorInput()) setConfirmationVisible(true);
  };

  /** Ejecuta la operación de confirm submit. */
  const confirmSubmit = async () => {
    const sensorInput = getSensorInput();
    if (!sensorInput) {
      setConfirmationVisible(false);
      return;
    }

    setConfirmationVisible(false);
    setSubmitting(true);
    try {
      await createSensor(sensorInput);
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
  const selectedSiteName =
    selectedSite?.name ??
    params.siteName ??
    (selectedSiteId ? `Centro ${selectedSiteId}` : 'un centro');

  return (
    <SafeAreaView style={styles.container}>
      <Modal
        visible={confirmationVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmationVisible(false)}
      >
        <View style={styles.confirmationOverlay}>
          <View style={styles.confirmationCard}>
            <Text style={styles.confirmationTitle}>Confirmar registro</Text>
            <Text style={styles.confirmationMessage}>
              ¿Confirmas que quieres agregar un nuevo sensor en el centro{' '}
              {selectedSiteName}, en {position === 'ponton' ? 'Pontón' : 'Jaula'}?
            </Text>
            <View style={styles.confirmationActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmationVisible(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void confirmSubmit()}
                style={styles.confirmButton}
                disabled={submitting}
              >
                <Text style={styles.confirmButtonText}>
                  {submitting ? 'Agregando...' : 'Sí, agregar'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver a centros"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={22} color="#1672CE" />
          </Pressable>
          <Text style={styles.title} numberOfLines={1}>Nuevo sensor</Text>
        </View>
        <Text style={styles.subtitle}>
          Centro: {selectedSiteName} · Posición: {position === 'ponton' ? 'Pontón' : 'Jaula'}
        </Text>
        <ErrorBanner message={error} />

        {loading ? (
          <ActivityIndicator size="large" color="#1A5CFF" style={styles.loader} />
        ) : (
          <>
            <View style={styles.formCard}>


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
                onPress={requestConfirmation}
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 36 },
  header: { minHeight: 112, flexDirection: 'row', alignItems: 'center' },
  backButton: {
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
  title: { flex: 1, color: '#34383D', fontSize: 23, fontWeight: '700', marginLeft: 12 },
  subtitle: { color: '#69727C', fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 16 },
  confirmationOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
  },
  confirmationCard: {
    width: '100%',
    maxWidth: 420,
    padding: 22,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  confirmationTitle: { color: '#34383D', fontSize: 19, fontWeight: '700' },
  confirmationMessage: { color: '#4B5560', fontSize: 15, lineHeight: 22, marginTop: 12 },
  confirmationActions: { flexDirection: 'row', gap: 10, marginTop: 22 },
  cancelButton: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E1E6EC',
  },
  cancelButtonText: { color: '#4B5560', fontSize: 16, fontWeight: '700' },
  confirmButton: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#1672CE',
  },
  confirmButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  formCard: {
    marginTop: 12,
    padding: 20,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  loader: { marginTop: 40 },
  label: {
    color: '#69727C',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 7,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 16,
    backgroundColor: '#F0F3F7',
    color: '#171B20',
    paddingHorizontal: 14,
    fontSize: 15,
  },
  positionRow: { flexDirection: 'row', gap: 10 },
  position: {
    flex: 1,
    minHeight: 60,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionActive: { backgroundColor: '#1672CE', borderColor: '#1672CE' },
  positionText: { color: '#4B5560', fontWeight: '700', fontSize: 16 },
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
