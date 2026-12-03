import { ApiError } from '@/api/client';
import { getSite, getSites, Site, SiteSensor } from '@/api/sites';
import { getSensors, type Sensor } from '@/api/sensors';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import MapView, { Marker, type Region } from 'react-native-maps';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STATUS_LABELS = {
  ok: ['En línea', '#DCFCE7', '#15803D'],
  out_of_range: ['Fuera de rango', '#FEF3C7', '#B45309'],
  no_data: ['Sin datos', '#FCE7EF', '#BE185D'],
} as const;

function statusColor(status: SiteSensor['status']) {
  if (status === 'ok') return '#12A879';
  if (status === 'out_of_range') return '#E58B18';
  return '#E44F58';
}

function hasValidCoordinates(site: Site) {
  return (
    Number.isFinite(site.latitude) &&
    site.latitude >= -90 &&
    site.latitude <= 90 &&
    Number.isFinite(site.longitude) &&
    site.longitude >= -180 &&
    site.longitude <= 180
  );
}

function getSiteMarkerColor(site: Site) {
  const sensors = site.sensors ?? [];
  if (
    sensors.some(
      (sensor) => sensor.transmitting === false || sensor.status === 'no_data',
    )
  ) {
    return '#E44F58';
  }
  if (sensors.some((sensor) => sensor.status === 'out_of_range')) {
    return '#E5A100';
  }
  return '#12A879';
}

function getSitesRegion(sites: Site[]): Region | null {
  if (sites.length === 0) return null;

  const latitudes = sites.map((site) => site.latitude);
  const longitudes = sites.map((site) => site.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const aspectRatio = 1.35;
  const baseDelta = Math.max(
    maxLatitude - minLatitude,
    (maxLongitude - minLongitude) / aspectRatio,
    0.06,
  );

  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta: Math.min(180, baseDelta * 1.3),
    longitudeDelta: Math.min(360, baseDelta * aspectRatio * 1.3),
  };
}

export default function CenterScreen() {
  const [sites, setSites] = useState<Site[]>([]);
  const [site, setSite] = useState<Site | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<SiteSensor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await getSites({ active: true, page: 1, page_size: 100 });
        let allSensors: Sensor[] = [];

        if (result.data.some((item) => !Array.isArray(item.sensors))) {
          let page = 1;
          let totalCount = Number.POSITIVE_INFINITY;

          while (allSensors.length < totalCount) {
            const sensorPage = await getSensors({ page, page_size: 100 });
            allSensors = allSensors.concat(sensorPage.data);
            totalCount = sensorPage.meta.totalCount;
            if (sensorPage.data.length === 0 && allSensors.length < totalCount) {
              throw new Error('No se pudieron cargar todos los estados de sensores.');
            }
            page += 1;
          }
        }

        const sensorsBySite = new Map<number, Sensor[]>();
        allSensors.forEach((sensor) => {
          const siteSensors = sensorsBySite.get(sensor.site_id) ?? [];
          siteSensors.push(sensor);
          sensorsBySite.set(sensor.site_id, siteSensors);
        });
        const sitesWithSensors: Site[] = result.data.map((item) => ({
          ...item,
          sensors: item.sensors ?? sensorsBySite.get(item.id) ?? [],
        }));

        setSites(sitesWithSensors);
        if (sitesWithSensors[0]) {
          const firstSite = await getSite(sitesWithSensors[0].id);
          setSite(firstSite);
          setSelectedSensor(firstSite.sensors?.[0] ?? null);
        }
      } catch (caughtError) {
        setError(
          caughtError instanceof ApiError
            ? errorMessage(caughtError)
            : 'No se pudieron cargar los centros y los estados de sus sensores.',
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selectSite = async (siteId: number) => {
    setLoading(true);
    setError(null);
    try {
      const selectedSite = await getSite(siteId);
      setSite(selectedSite);
      setSelectedSensor(selectedSite.sensors?.[0] ?? null);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? errorMessage(caughtError)
          : 'No se pudo cargar el centro.',
      );
    } finally {
      setLoading(false);
    }
  };

  const sensors = site?.sensors ?? [];
  const online = sensors.filter((sensor) => sensor.status === 'ok').length;
  const alerts = sensors.length - online;
  const maxDepth = Math.max(20, ...sensors.map((sensor) => sensor.depth));
  const mapSites = useMemo(() => sites.filter(hasValidCoordinates), [sites]);
  const invalidCoordinateCount = sites.length - mapSites.length;
  const initialRegion = useMemo(() => getSitesRegion(mapSites), [mapSites]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>ULAtorts</Text>
        <Text style={styles.title}>Centro</Text>
        <Text style={styles.subtitle}>
          Explora tus centros y revisa el estado de sus sensores.
        </Text>
        <ErrorBanner message={error} />

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Mapa de centros de cultivo</Text>
            <Text style={styles.sectionHint}>
              Toca un marcador para ver sus sensores.
            </Text>
          </View>
          <Text style={styles.siteCount}>{sites.length}</Text>
        </View>

        {Platform.OS === 'web' ? (
          <View style={[styles.map, styles.mapUnavailable]}>
            <Text style={styles.mapUnavailableText}>
              El mapa satelital está disponible en iOS y Android.
            </Text>
          </View>
        ) : initialRegion ? (
          <MapView
            style={styles.map}
            mapType="satellite"
            initialRegion={initialRegion}
            zoomEnabled
            scrollEnabled
            rotateEnabled={false}
            pitchEnabled={false}
          >
            {mapSites.map((item) => {
              const isSelected = site?.id === item.id;

              return (
                <Marker
                  key={item.id}
                  coordinate={{
                    latitude: item.latitude,
                    longitude: item.longitude,
                  }}
                  title={item.name}
                  description={item.area}
                  onPress={() => selectSite(item.id)}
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
          <View style={[styles.map, styles.mapUnavailable]}>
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
        <Text style={styles.mapCaption}>
          Arrastra para mover · Pellizca para acercar o alejar
        </Text>
        <View style={styles.mapLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#E44F58' }]} />
            <Text style={styles.legendText}>Desconectado</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#E5A100' }]} />
            <Text style={styles.legendText}>Fuera de rango</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#12A879' }]} />
            <Text style={styles.legendText}>Sin alertas</Text>
          </View>
        </View>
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

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{sensors.length}</Text>
                <Text style={styles.statLabel}>Sensores</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statNumber, styles.onlineNumber]}>{online}</Text>
                <Text style={styles.statLabel}>En línea</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statNumber, styles.alertNumber]}>{alerts}</Text>
                <Text style={styles.statLabel}>Con alerta</Text>
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Ubicación de sensores</Text>
                <Text style={styles.sectionHint}>
                  Toca una jaula o pontón para ver su corte lateral.
                </Text>
              </View>
            </View>

            <View style={styles.topView}>
              <View style={styles.diagramHint}>
                <Text style={styles.diagramHintText}>Vista superior · distribución esquemática</Text>
              </View>
              {sensors.map((sensor, index) => {
                const isSelected = selectedSensor?.id === sensor.id;
                const left = 14 + (index % 3) * 31;
                const top = 33 + Math.floor(index / 3) * 36;

                return (
                  <Pressable
                    key={sensor.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver ${sensor.sensor_name}, ${sensor.depth} metros`}
                    onPress={() => setSelectedSensor(sensor)}
                    style={[
                      styles.sensorPosition,
                      { left: `${left}%`, top: `${top}%` },
                    ]}
                  >
                    <View
                      style={[
                        sensor.position === 'jaula'
                          ? styles.cageShape
                          : styles.pontoonShape,
                        isSelected && styles.sensorShapeSelected,
                      ]}
                    >
                      <View
                        style={[
                          styles.sensorStatusDot,
                          { backgroundColor: statusColor(sensor.status) },
                        ]}
                      />
                      <Text style={styles.sensorDepth}>{sensor.depth}</Text>
                    </View>
                    <Text numberOfLines={1} style={styles.sensorPositionLabel}>
                      {sensor.sensor_name}
                    </Text>
                  </Pressable>
                );
              })}
              {sensors.length === 0 && (
                <Text style={styles.emptyDiagramText}>
                  Este centro todavía no tiene sensores.
                </Text>
              )}
            </View>

            <Text style={styles.lateralTitle}>
              Vista lateral{selectedSensor ? ` · ${selectedSensor.sensor_name}` : ''}
            </Text>
            <View style={styles.lateralView}>
              <View style={styles.waterSurface} />
              <View style={styles.depthMarkings}>
                {[0, 5, 10, 15, 20].map((depth) => (
                  <View key={depth} style={styles.depthRow}>
                    <Text style={styles.depthLabel}>{depth} m</Text>
                    <View style={styles.depthDash} />
                  </View>
                ))}
              </View>
              {selectedSensor ? (
                <>
                  <View style={styles.sensorCable} />
                  <View
                    style={[
                      styles.lateralSensor,
                      {
                        top: `${Math.min(
                          84,
                          12 + (selectedSensor.depth / maxDepth) * 72,
                        )}%`,
                        backgroundColor: statusColor(selectedSensor.status),
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.lateralSensorLabel,
                      {
                        top: `${Math.min(
                          81,
                          9 + (selectedSensor.depth / maxDepth) * 72,
                        )}%`,
                      },
                    ]}
                  >
                    {selectedSensor.depth} m ·{' '}
                    {STATUS_LABELS[selectedSensor.status][0]}
                  </Text>
                </>
              ) : (
                <Text style={styles.noSelectionText}>
                  Selecciona un sensor para ver su profundidad.
                </Text>
              )}
              <View style={styles.seabed} />
            </View>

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F7FB' },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  brand: { color: '#697B8C', fontSize: 13, fontWeight: '700', marginTop: 12 },
  title: { color: '#102D46', fontSize: 27, fontWeight: '800', marginTop: 3 },
  subtitle: { color: '#62768A', fontSize: 14, marginTop: 4, marginBottom: 18 },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 8,
  },
  sectionTitle: { color: '#102D46', fontSize: 17, fontWeight: '800' },
  sectionHint: { color: '#718397', fontSize: 12, marginTop: 3 },
  siteCount: {
    color: '#FFFFFF',
    backgroundColor: '#1672CE',
    overflow: 'hidden',
    borderRadius: 14,
    minWidth: 29,
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 12,
    fontWeight: '700',
  },
  map: {
    height: 260,
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: '#153A51',
  },
  mapUnavailable: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  mapUnavailableText: {
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'center',
  },
  mapMarkerContent: {
    width: 112,
    height: 52,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  markerDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderColor: '#12A879',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#061D2A',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  markerDotSelected: { width: 37, height: 37, borderRadius: 19, borderWidth: 3 },
  markerCore: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#1672CE' },
  markerCoreSelected: { width: 11, height: 11, borderRadius: 6 },
  markerLabel: {
    color: '#FFFFFF',
    backgroundColor: '#1672CE',
    borderRadius: 9,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 3,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 3,
    maxWidth: 108,
  },
  mapCaption: { color: '#8292A1', fontSize: 10, marginTop: 7, marginBottom: 13 },
  mapLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 14,
    rowGap: 8,
    marginBottom: 13,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 9, height: 9, borderRadius: 5, marginRight: 5 },
  legendText: { color: '#62768A', fontSize: 10, fontWeight: '600' },
  coordinatesWarning: {
    color: '#B45309',
    fontSize: 12,
    marginTop: -7,
    marginBottom: 12,
  },
  loader: { marginVertical: 34 },
  siteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 12,
  },
  siteTitleGroup: { flex: 1 },
  siteName: { color: '#102D46', fontSize: 22, fontWeight: '800' },
  siteArea: { color: '#6E8295', fontSize: 13, marginTop: 2 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E4F7EF',
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginLeft: 8,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#12A879' },
  liveText: { color: '#167B5B', fontSize: 11, fontWeight: '700', marginLeft: 5 },
  statsRow: { flexDirection: 'row', gap: 9, marginBottom: 20 },
  statCard: {
    flex: 1,
    minHeight: 76,
    backgroundColor: '#FFFFFF',
    borderColor: '#E1E9F0',
    borderWidth: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumber: { color: '#102D46', fontSize: 24, fontWeight: '800' },
  onlineNumber: { color: '#12A879' },
  alertNumber: { color: '#E58B18' },
  statLabel: { color: '#718397', fontSize: 12, marginTop: 2 },
  topView: {
    height: 228,
    backgroundColor: '#D7EFF8',
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    marginTop: 3,
    marginBottom: 19,
  },
  diagramHint: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 1,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  diagramHintText: { color: '#62768A', fontSize: 11, fontWeight: '600' },
  sensorPosition: {
    position: 'absolute',
    width: 95,
    alignItems: 'center',
    marginLeft: -25,
  },
  cageShape: {
    width: 66,
    height: 66,
    borderRadius: 34,
    backgroundColor: '#F4F0E4',
    borderWidth: 3,
    borderColor: '#8BA7B5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pontoonShape: {
    width: 76,
    height: 45,
    borderRadius: 12,
    backgroundColor: '#F4F0E4',
    borderWidth: 3,
    borderColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorShapeSelected: { borderColor: '#1672CE', borderWidth: 4 },
  sensorStatusDot: {
    position: 'absolute',
    top: -5,
    left: -4,
    width: 19,
    height: 19,
    borderRadius: 10,
    borderColor: '#FFFFFF',
    borderWidth: 2,
  },
  sensorDepth: { color: '#102D46', fontSize: 12, fontWeight: '800' },
  sensorPositionLabel: {
    color: '#102D46',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
    maxWidth: 94,
    textAlign: 'center',
  },
  emptyDiagramText: {
    position: 'absolute',
    top: '57%',
    alignSelf: 'center',
    color: '#62768A',
    fontSize: 13,
  },
  lateralTitle: { color: '#102D46', fontSize: 17, fontWeight: '800', marginBottom: 9 },
  lateralView: {
    height: 260,
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#8CC8E2',
    borderColor: '#D6E6EF',
    borderWidth: 1,
    position: 'relative',
  },
  waterSurface: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 25,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  depthMarkings: { position: 'absolute', left: 8, right: 8, top: 26, bottom: 23 },
  depthRow: {
    height: '25%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  depthLabel: { color: '#153B55', fontSize: 11, fontWeight: '700', width: 36 },
  depthDash: {
    flex: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.65)',
  },
  sensorCable: {
    position: 'absolute',
    top: 27,
    bottom: 25,
    left: '49%',
    width: 3,
    backgroundColor: '#173D58',
  },
  lateralSensor: {
    position: 'absolute',
    left: '46%',
    width: 22,
    height: 22,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    zIndex: 2,
  },
  lateralSensorLabel: {
    position: 'absolute',
    left: '53%',
    color: '#102D46',
    fontSize: 12,
    fontWeight: '800',
    textShadowColor: '#FFFFFF',
    textShadowRadius: 3,
    zIndex: 2,
  },
  noSelectionText: {
    position: 'absolute',
    alignSelf: 'center',
    top: '48%',
    color: '#153B55',
    fontSize: 12,
  },
  seabed: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 22,
    backgroundColor: '#C6B994',
  },
  button: {
    minHeight: 58,
    borderRadius: 17,
    backgroundColor: '#1672CE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    shadowColor: '#1672CE',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
