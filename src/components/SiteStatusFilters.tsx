import type { Site, SiteSensor } from '@/api/sites';
import { Pressable, StyleSheet, Text, View } from 'react-native';

// Colores base usados para los estados agregados de los centros.
const SITE_STATUS_COLORS = {
  disconnected: '#E44F58',
  out_of_range: '#E5A100',
  ok: '#12A879',
} as const;

export type SiteStatusFilter = keyof typeof SITE_STATUS_COLORS;

/** Obtiene los datos necesarios para sensor status. */
export function getSensorStatus(
  sensor: Pick<SiteSensor, 'transmitting' | 'status'>,
): SiteStatusFilter {
  if (!sensor.transmitting || sensor.status === 'no_data') return 'disconnected';
  return sensor.status === 'ok' ? 'ok' : 'out_of_range';
}

/** Obtiene los datos necesarios para sensor status color. */
export function getSensorStatusColor(
  sensor: Pick<SiteSensor, 'transmitting' | 'status'>,
) {
  return SITE_STATUS_COLORS[getSensorStatus(sensor)];
}

// Etiquetas y colores normal/activo de cada filtro de centro.
const SITE_STATUS_FILTERS: {
  value: SiteStatusFilter;
  label: string;
  pluralLabel?: string;
  color: string;
}[] = [
  { value: 'disconnected', label: 'Desconectado', pluralLabel: 'Desconectados', color: SITE_STATUS_COLORS.disconnected },
  { value: 'out_of_range', label: 'Fuera de rango', color: SITE_STATUS_COLORS.out_of_range },
  { value: 'ok', label: 'Sin alertas', color: SITE_STATUS_COLORS.ok },
];

// Prioriza desconectado, luego fuera de rango y, si no hay alertas, sin alertas.
export function getSiteStatus(site: Site): SiteStatusFilter {
  const sensors = site.sensors ?? [];
  if (sensors.some((sensor) => getSensorStatus(sensor) === 'disconnected')) {
    return 'disconnected';
  }
  if (sensors.some((sensor) => getSensorStatus(sensor) === 'out_of_range')) {
    return 'out_of_range';
  }
  return 'ok';
}

// Devuelve el color del marcador según el estado agregado del centro.
export function getSiteMarkerColor(site: Site) {
  return SITE_STATUS_COLORS[getSiteStatus(site)];
}

// Devuelve todos los centros o solo los que coinciden con el filtro activo.
export function filterSitesByStatus(
  sites: Site[],
  status: SiteStatusFilter | null,
) {
  return status === null
    ? sites
    : sites.filter((site) => getSiteStatus(site) === status);
}

interface SiteStatusFiltersProps {
  sites: Site[];
  selected: SiteStatusFilter | null;
  onSelect: (status: SiteStatusFilter) => void;
}

// Muestra botones de estado y el número de centros en cada categoría.
export function SiteStatusFilters({
  sites,
  selected,
  onSelect,
}: SiteStatusFiltersProps) {
  // Calcula los conteos de las categorías visibles en el mapa.
  const counts = sites.reduce<Record<SiteStatusFilter, number>>(
    (result, site) => {
      result[getSiteStatus(site)] += 1;
      return result;
    },
    { disconnected: 0, out_of_range: 0, ok: 0 },
  );

  return (
    <View style={styles.container}>
      {SITE_STATUS_FILTERS.map((filter) => {
        const isSelected = selected === filter.value;
        const isMuted = selected !== null && !isSelected;
        const count = counts[filter.value];
        const label = count === 1
          ? filter.label
          : filter.pluralLabel ?? filter.label;

        return (
          <View key={filter.value} style={styles.filterItem}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Filtrar centros: ${label} (${count})`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(filter.value)}
              style={[
                styles.button,
                isMuted && styles.inactiveButton,
                {
                  borderColor: filter.color,
                  backgroundColor: isSelected ? filter.color : '#FFFFFF',
                },
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.label, isSelected && styles.labelSelected]}
              >
                {label}
              </Text>
              <Text style={[styles.count, isSelected && styles.labelSelected]}>
                {count}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

// Estilos del grupo de filtros, sus botones y los conteos.
const styles = StyleSheet.create({
  container: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 12 },
  filterItem: { flex: 1, minWidth: 0, alignItems: 'center' },
  button: { width: '100%', minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderWidth: 1, borderColor: '#E1E6EC', borderRadius: 18, paddingHorizontal: 8, paddingVertical: 10, backgroundColor: '#FFFFFF' },
  inactiveButton: { opacity: 0.55 },
  label: { flexShrink: 1, color: '#4B5560', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  count: { flexShrink: 0, color: '#4B5560', fontSize: 12, fontWeight: '700' },
  labelSelected: { color: '#FFFFFF' },
});
