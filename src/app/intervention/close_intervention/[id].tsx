import { ApiError } from '@/api/client';
import { closeIntervention, getInterventions, Intervention, InterventionOutcome, } from '@/api/interventions';
import { getSite } from '@/api/sites';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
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
  opened_by_name?: string;
};

const OUTCOMES: { value: InterventionOutcome; label: string }[] = [
  { value: 'back_online', label: 'Volvió en línea' },
  { value: 'replaced', label: 'Reemplazado' },
  { value: 'reconfigured', label: 'Reconfigurado' },
  { value: 'no_fault_found', label: 'Sin falla' },
];

export default function InterventionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [intervention, setIntervention] = useState<InterventionWithNames | null>(null);
  const [siteName, setSiteName] = useState('');
  const [outcome, setOutcome] = useState<InterventionOutcome | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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

  const submit = async () => {
    if (!intervention || !outcome) return;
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.brand} numberOfLines={1}>Intervención #{id}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1A5CFF" style={styles.loader} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ErrorBanner message={error} />

          <View style={styles.card}>
            <Text style={styles.title}>Registrar cierre</Text>
            <Text style={styles.subtitle}>Completa el resultado de la intervención</Text>

            {intervention && (
              <>
              <View style={styles.info}>
                <View style={styles.infoHeading}>
                  <Text style={styles.siteName}>{siteName || 'Centro'}</Text>
                  <Text style={styles.openBadge}>• Abierto</Text>
                </View>
                <Text style={styles.infoText}>
                  {intervention.sensor_name
                    ? `Sensor ${intervention.sensor_name}`
                    : intervention.sensor_id
                      ? `Sensor ${intervention.sensor_id}`
                      : 'Intervención general'}
                </Text>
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
                <Text style={styles.detailMeta}>{intervention.opened_at}</Text>
              </View>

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
                onPress={() =>
                  Alert.alert(
                    'Confirmar cierre',
                    '¿Estás seguro de cerrar esta intervención?',
                    [
                      { text: 'Cancelar', style: 'cancel' },
                      {
                        text: 'Cerrar intervención',
                        style: 'destructive',
                        onPress: submit,
                      },
                    ],
                  )
                }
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  back: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: '#3F454B', fontSize: 32, lineHeight: 38 },
  brand: {
    flex: 1,
    color: '#34383D',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 12,
  },
  loader: { marginTop: 80 },
  content: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 36 },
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
  info: {
    borderRadius: 18,
    backgroundColor: '#F0F3F7',
    padding: 16,
    marginBottom: 12,
  },
  infoHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  siteName: { flex: 1, color: '#34383D', fontSize: 18, fontWeight: '700' },
  infoText: { color: '#252A30', fontSize: 15, marginTop: 10 },
  openBadge: {
    backgroundColor: '#FEE2E2',
    color: '#B91C1C',
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
  },
  detailRow: {
    padding: 16,
    marginTop: 2,
    marginBottom: 10,
    borderRadius: 18,
    backgroundColor: '#F0F3F7',
  },
  detailLabel: { color: '#69727C', fontSize: 14, marginBottom: 7 },
  detailValue: { color: '#171B20', fontSize: 16, fontWeight: '600' },
  detailMeta: { color: '#69727C', fontSize: 13, marginTop: 6 },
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
