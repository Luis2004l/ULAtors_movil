import { ErrorBanner } from '@/components/ErrorBanner';
import SensorDepthGraph from '@/components/SensorDepthGraph';
import styles from '@/components/centerScreenStyles';
import {
  getSiteMarkerColor,
  SiteStatusFilters,
} from '@/components/SiteStatusFilters';
import useCenterDashboard from '@/hooks/useCenterDashboard';
import { router } from 'expo-router';
import { useRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

// Configura los indicadores de estado que filtran los sensores de ambos gráficos.
const SENSOR_FILTERS = [
  { status: null, label: 'Total', selectedCard: styles.statCardSelected, selectedText: styles.selectedFilterText },
  { status: 'ok', label: 'En línea', selectedCard: styles.onlineCardSelected, numberStyle: styles.onlineNumber, selectedText: styles.selectedFilterText },
  { status: 'out_of_range', label: 'Fuera de rango', selectedCard: styles.alertCardSelected, numberStyle: styles.alertNumber, selectedText: styles.alertFilterText },
  { status: 'no_data', label: 'Sin datos', selectedCard: styles.noDataCardSelected, numberStyle: styles.noDataNumber, selectedText: styles.selectedFilterText },
] as const;

export default function CenterScreen() {
  const mapRef = useRef<MapView | null>(null);
  // El hook reúne los datos del centro, la selección y la lógica de los filtros.
  const {
    sites,
    site,
    selectedSensor,
    setSelectedSensor,
    statusFilter,
    sensorStatusFilter,
    setSensorStatusFilter,
    loading,
    error,
    mapSites,
    visibleMapSites,
    invalidCoordinateCount,
    initialRegion,
    sensors,
    sensorCounts,
    depthScale,
    cageSensors,
    pontoonSensors,
    visibleCageSensors,
    visiblePontoonSensors,
    selectSiteFromList,
    handleMapMarkerPress,
    toggleStatusFilter,
    clearSiteSelection,
    toggleSensorStatusFilter,
  } = useCenterDashboard(mapRef);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>ULAtorts</Text>
        <Text style={styles.title}>Centros</Text>

        <ErrorBanner message={error} />

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Mapa de centros de cultivo</Text>
          <Text style={styles.siteCount}>
            {statusFilter === null ? sites.length : visibleMapSites.length}
          </Text>
        </View>

        {/* Selector rápido para elegir un centro o volver a la vista general. */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.siteFilters}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: site === null }}
            style={[styles.filter, site === null && styles.filterActive]}
            onPress={clearSiteSelection}
          >
            <Text style={[styles.filterText, site === null && styles.filterTextActive]}>
              Todos
            </Text>
          </Pressable>
          {sites.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: site?.id === item.id }}
              style={[styles.filter, site?.id === item.id && styles.filterActive]}
              onPress={() => selectSiteFromList(item.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  site?.id === item.id && styles.filterTextActive,
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Mapa satelital con marcadores de color según el estado de cada centro. */}
        <View style={styles.map}>
          {Platform.OS === 'web' ? (
            <View style={styles.mapUnavailable}>
              <Text style={styles.mapUnavailableText}>
                El mapa satelital está disponible en iOS y Android.
              </Text>
            </View>
          ) : initialRegion ? (
            <MapView
              ref={mapRef}
              style={styles.mapContent}
              mapType="satellite"
              initialRegion={initialRegion}
              zoomEnabled
              scrollEnabled
              rotateEnabled={false}
              pitchEnabled={false}
            >
              {visibleMapSites.map((item) => {
                const isSelected = site?.id === item.id;

                return (
                  <Marker
                    key={item.id}
                    coordinate={{
                      latitude: item.latitude,
                      longitude: item.longitude,
                    }}
                    onPress={() => handleMapMarkerPress(item.id)}
                  >
                    <View style={styles.mapMarkerContent}>
                      <View
                        style={[
                          styles.markerDot,
                          { borderColor: getSiteMarkerColor(item) },
                          isSelected && styles.markerDotSelected,
                        ]}
                      >
                        <View
                          style={[
                            styles.markerCore,
                            { backgroundColor: getSiteMarkerColor(item) },
                            isSelected && styles.markerCoreSelected,
                          ]}
                        />
                      </View>
                      {isSelected && (
                        <Text numberOfLines={1} style={styles.markerLabel}>
                          {item.name}
                        </Text>
                      )}
                    </View>
                  </Marker>
                );
              })}
            </MapView>
          ) : (
            <View style={styles.mapUnavailable}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.mapUnavailableText}>
                  {sites.length > 0
                    ? 'Los centros recibidos no tienen coordenadas válidas.'
                    : 'No hay centros para mostrar.'}
                </Text>
              )}
            </View>
          )}
        </View>
        {statusFilter !== null && visibleMapSites.length === 0 && (
          <Text style={styles.emptyFilterMessage}>No hay centros con este estado.</Text>
        )}
        <SiteStatusFilters
          sites={mapSites}
          selected={statusFilter}
          onSelect={toggleStatusFilter}
        />
        {invalidCoordinateCount > 0 && (
          <Text style={styles.coordinatesWarning}>
            {invalidCoordinateCount} centro(s) no se muestran porque sus coordenadas
            no son válidas.
          </Text>
        )}

        {loading ? (
          <ActivityIndicator size="large" color="#1672CE" style={styles.loader} />
        ) : site ? (
          <>
            {/* Resumen del centro y filtros por estado de sus sensores. */}
            <View style={styles.siteHeader}>
              <View style={styles.siteTitleGroup}>
                <Text style={styles.siteName}>{site.name}</Text>
                <Text style={styles.siteArea}>{site.area}</Text>
              </View>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Centro</Text>
              </View>
            </View>

            <View style={styles.sensorStatsGrid}>
              {SENSOR_FILTERS.map((filter) => {
                const isSelected = sensorStatusFilter === filter.status;
                const count =
                  filter.status === null ? sensors.length : sensorCounts[filter.status];
                const accessibilityLabel =
                  filter.status === null
                    ? `Mostrar todos los sensores, ${count}`
                    : `Filtrar sensores ${filter.label.toLowerCase()}, ${count}`;

                return (
                  <Pressable
                    key={filter.status ?? 'all'}
                    accessibilityRole="button"
                    accessibilityLabel={accessibilityLabel}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() =>
                      filter.status === null
                        ? setSensorStatusFilter(null)
                        : toggleSensorStatusFilter(filter.status)
                    }
                    style={[
                      styles.statCard,
                      isSelected && filter.selectedCard,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statNumber,
                        filter.numberStyle,
                        isSelected && filter.selectedText,
                      ]}
                    >
                      {count}
                    </Text>
                    <Text
                      style={[
                        styles.statLabel,
                        isSelected && filter.selectedText,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Los sensores se agrupan en gráficos independientes por estructura. */}
            <SensorDepthGraph
              title={`Jaulas · ${visibleCageSensors.length}`}
              position="jaula"
              sensors={visibleCageSensors}
              depthScale={depthScale}
              selectedSensorId={selectedSensor?.id ?? null}
              onSelectSensor={setSelectedSensor}
              emptyMessage={
                cageSensors.length === 0
                  ? 'Este centro no tiene sensores en jaulas.'
                  : 'No hay sensores de jaula con este estado.'
              }
            />
            <SensorDepthGraph
              title={`Pontones · ${visiblePontoonSensors.length}`}
              position="ponton"
              sensors={visiblePontoonSensors}
              depthScale={depthScale}
              selectedSensorId={selectedSensor?.id ?? null}
              onSelectSensor={setSelectedSensor}
              emptyMessage={
                pontoonSensors.length === 0
                  ? 'Este centro no tiene sensores en pontones.'
                  : 'No hay sensores de pontón con este estado.'
              }
            />

            {/* Abre el formulario de registro asociado al centro seleccionado. */}
            <Pressable
              style={styles.button}
              onPress={() =>
                router.push({
                  pathname: '/sensor/new_sensor',
                  params: { siteId: String(site.id) },
                })
              }
            >
              <Text style={styles.buttonText}>Registrar nuevo sensor</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
