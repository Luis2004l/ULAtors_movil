import { ApiError } from '@/api/client';
import { closeIntervention, getInterventions, Intervention, InterventionOutcome, } from '@/api/interventions';
import { getSite } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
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
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type InterventionWithNames = Intervention & {
  site_name?: string;
  sensor_name?: string;
};

const OUTCOMES: { value: InterventionOutcome; label: string }[] = [
  { value: 'back_online', label: 'Volvió en línea' },
  { value: 'replaced', label: 'Reemplazado' },
  { value: 'reconfigured', label: 'Reconfigurado' },
  { value: 'no_fault_found', label: 'Sin falla' },
];

/** Renderiza el componente InterventionDetailScreen. */
export default function InterventionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [intervention, setIntervention] = useState<InterventionWithNames | null>(null);
  const [siteName, setSiteName] = useState('');
  const [outcome, setOutcome] = useState<InterventionOutcome | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    /** Ejecuta la lógica de load. */
    const load = async () => {
      try {
        const result = await getInterventions({
          status: 'open',
          page: 1,
          page_size: 100,
        });
        const found = (result.data as InterventionWithNames[]).find(
          (item) => String(item.id) === String(id),
        );
        if (!found) {
          setError('La intervención no está disponible o ya fue cerrada.');
          return;
        }
        setIntervention(found);
        try {
          const site = await getSite(found.site_id);
          setSiteName(found.site_name || site.name);
        } catch {
          setSiteName(found.site_name || `Centro ${found.site_id}`);
        }
      } catch (caughtError) {
        setError(
          caughtError instanceof ApiError
            ? errorMessage(caughtError)
            : 'No se pudo cargar la intervención.',
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  /** Ejecuta la operación de submit. */
  const submit = async () => {
    if (!intervention || !outcome) return;
    setConfirmVisible(false);
    setSubmitting(true);
    setError(null);
    try {
      await closeIntervention(intervention.id, {
        outcome,
        outcome_notes: notes.trim() || undefined,
      });
      router.replace('/(tabs)');
    } catch (caughtError) {
      if (caughtError instanceof ApiError) {
        setError(
          caughtError.status === 409
            ? 'Esta intervención ya fue cerrada.'
            : caughtError.status === 403
              ? 'Tu usuario no tiene permisos para cerrar intervenciones.'
              : errorMessage(caughtError),
        );
      } else {
        setError('No se pudo cerrar la intervención.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const interventionContext = intervention
    ? `${siteName || `Centro ${intervention.site_id}`} · ${
        intervention.sensor_name
          ? `Sensor ${intervention.sensor_name}`
          : intervention.sensor_id
            ? `Sensor ${intervention.sensor_id}`
            : 'Intervención general'
      }`
    : 'Completa el resultado de la intervención';

  return (
    <SafeAreaView style={styles.container}>
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setConfirmVisible(false)}
            accessibilityLabel="Cancelar cierre"
          />
          <View style={styles.confirmDialog} accessibilityRole="alert">
            <Text style={styles.confirmTitle}>Confirmar cierre</Text>
            <Text style={styles.confirmMessage}>
              ¿Estás seguro de cerrar esta intervención?
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmVisible(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={submit}
                style={styles.confirmButton}
              >
                <Text style={styles.confirmButtonText}>Cerrar intervención</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.brand} numberOfLines={1}>Cerrar intervención #{id}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1A5CFF" style={styles.loader} />
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <ErrorBanner message={error} />

          <View style={styles.card}>
            <Text style={styles.title}>Registrar cierre</Text>
            <Text style={styles.subtitle}>{interventionContext}</Text>

            {intervention && (
              <>
                <Text style={styles.sectionLabel}>Resultado de la intervención</Text>
                <View style={styles.outcomes}>
                  {OUTCOMES.map((option) => (
                    <Pressable
                      key={option.value}
                      style={[
                        styles.outcome,
                        outcome === option.value && styles.outcomeActive,
                      ]}
                      onPress={() => setOutcome(option.value)}
                    >
                      <Text
                        style={[
                          styles.outcomeText,
                          outcome === option.value && styles.outcomeTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <TextInput
                  style={styles.notes}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Notas opcionales…"
                  placeholderTextColor="#94A3B8"
                  multiline
                />

                <Pressable
                  style={[
                    styles.button,
                    (!outcome || submitting) && styles.buttonDisabled,
                  ]}
                  onPress={() => setConfirmVisible(true)}
                  disabled={!outcome || submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>CERRAR INTERVENCIÓN</Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </ScrollView>
      )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(32, 43, 54, 0.36)',
  },
  confirmDialog: {
    width: '100%',
    maxWidth: 420,
    padding: 22,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  confirmTitle: { color: '#34383D', fontSize: 20, fontWeight: '700' },
  confirmMessage: { color: '#69727C', fontSize: 15, lineHeight: 22, marginTop: 8 },
  confirmActions: { flexDirection: 'row', gap: 10, marginTop: 22 },
  cancelButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    backgroundColor: '#F4F7FA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  cancelButtonText: { color: '#4B5560', fontSize: 14, fontWeight: '700' },
  confirmButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  back: {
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
  brand: {
    flex: 1,
    color: '#34383D',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 12,
  },
  loader: { marginTop: 80 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 44 },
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
  title: { color: '#34383D', fontSize: 22, fontWeight: '700' },
  subtitle: { color: '#69727C', fontSize: 14, marginTop: 5, marginBottom: 16 },
  sectionLabel: {
    color: '#34383D',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 10,
  },
  outcomes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  outcome: {
    width: '48%',
    minHeight: 54,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 14,
    backgroundColor: '#F0F3F7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  outcomeActive: { backgroundColor: '#1672CE', borderColor: '#1672CE' },
  outcomeText: { color: '#4B5560', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  outcomeTextActive: { color: '#FFFFFF' },
  notes: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 14,
    backgroundColor: '#F0F3F7',
    color: '#171B20',
    marginTop: 16,
    paddingHorizontal: 14,
    paddingTop: 14,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  button: {
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
