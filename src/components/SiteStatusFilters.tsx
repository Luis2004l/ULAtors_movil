import type { Site } from '@/api/sites';
import { Pressable, StyleSheet, Text, View } from 'react-native';

// Colores base usados para los estados agregados de los centros.
const SITE_STATUS_COLORS = {
  disconnected: '#E44F58',
  out_of_range: '#E5A100',
  ok: '#12A879',
} as const;

export type SiteStatusFilter = keyof typeof SITE_STATUS_COLORS;

// Etiquetas y colores normal/activo de cada filtro de centro.
const SITE_STATUS_FILTERS: {
  value: SiteStatusFilter;
  label: string;
  color: string;
  activeColor: string;
  textColor: string;
  selectedTextColor: string;
}[] = [
  { value: 'disconnected', label: 'Desconectado', color: SITE_STATUS_COLORS.disconnected, activeColor: '#C92F3B', textColor: '#B4232F', selectedTextColor: '#FFFFFF' },
  { value: 'out_of_range', label: 'Fuera de rango', color: SITE_STATUS_COLORS.out_of_range, activeColor: '#F2C94C', textColor: '#795600', selectedTextColor: '#302400' },
  { value: 'ok', label: 'Sin alertas', color: SITE_STATUS_COLORS.ok, activeColor: '#118254', textColor: '#08724C', selectedTextColor: '#FFFFFF' },
];

// Prioriza desconectado, luego fuera de rango y, si no hay alertas, sin alertas.
export function getSiteStatus(site: Site): SiteStatusFilter {
  const sensors = site.sensors ?? [];
  if (sensors.some((sensor) => !sensor.transmitting || sensor.status === 'no_data')) return 'disconnected';
  if (sensors.some((sensor) => sensor.status === 'out_of_range')) {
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

        return (
          <View key={filter.value} style={styles.filterItem}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Filtrar centros: ${filter.label}`} accessibilityState={{ selected: isSelected }} onPress={() => onSelect(filter.value)} style={[styles.button, { borderColor: filter.color }, isSelected && { backgroundColor: filter.activeColor }, isMuted && styles.inactiveButton]}>
              <View style={[styles.statusDot, { backgroundColor: filter.color }]} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.label, { color: isSelected ? filter.selectedTextColor : filter.textColor }]}
              >
                {filter.label}
              </Text>
            </Pressable>
            <Text style={[styles.count, { color: filter.textColor }, isMuted && styles.inactiveCount]}>
              {count} {count === 1 ? 'centro' : 'centros'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// Estilos del grupo de filtros, sus botones y los conteos.
const styles = StyleSheet.create({
  container: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 13 },
  filterItem: { flex: 1, minWidth: 0, alignItems: 'center' },
  button: { width: '100%', minHeight: 48, flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: 18, paddingHorizontal: 6, paddingVertical: 9 },
  inactiveButton: { opacity: 0.4 },
  inactiveCount: { opacity: 0.4 },
  statusDot: { width: 9, height: 9, borderRadius: 5, marginRight: 5 },
  count: { marginTop: 4, fontSize: 12, fontWeight: '700' },
  label: { flexShrink: 1, fontSize: 12, fontWeight: '700' },
});
