import type { Site } from '@/api/sites';
import {
  CenterMapMarker,
  MARKER_ANCHOR_OFFSET,
  MARKER_HITBOX_SIZE,
  MarkerHitTarget,
  type MarkerDisplayPosition,
} from '@/components/CenterMapMarkers';
import styles from '@/components/centerScreenStyles';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import SignOutMenu from '@/components/SignOutMenu';
import {
  getSiteMarkerColor,
  SiteStatusFilters,
} from '@/components/SiteStatusFilters';
import useCenterDashboard from '@/hooks/useCenterDashboard';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

const SENSOR_SUMMARIES = [
  { key: 'total', label: 'Total' },
  { key: 'disconnected', label: 'Desconectados', numberStyle: styles.disconnectedNumber },
  { key: 'out_of_range', label: 'Fuera de rango', numberStyle: styles.alertNumber },
  { key: 'ok', label: 'En línea', numberStyle: styles.onlineNumber },
] as const;
const MAX_MERCATOR_LATITUDE = 85.05112878;

const DIRECTION_BUTTONS = {
  up: { label: 'Centro al norte', icon: 'chevron-up' },
  left: { label: 'Centro al oeste', icon: 'chevron-back' },
  right: { label: 'Centro al este', icon: 'chevron-forward' },
  down: { label: 'Centro al sur', icon: 'chevron-down' },
} as const;
type SiteDirection = keyof typeof DIRECTION_BUTTONS;
const MAP_NAVIGATION_ROWS: (SiteDirection | null)[][] = [
  [null, 'up', null],
  ['left', null, 'right'],
  [null, 'down', null],
];

interface SiteExpansion {
  site: Site;
  centerX: number;
  centerY: number;
  diameter: number;
}

function mercatorY(latitude: number) {
  const clampedLatitude = Math.max(
    -MAX_MERCATOR_LATITUDE,
    Math.min(MAX_MERCATOR_LATITUDE, latitude),
  );
  const radians = (clampedLatitude * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

function projectSitePosition(
  site: Site,
  region: Region,
  width: number,
  height: number,
) {
  const west = region.longitude - region.longitudeDelta / 2;
  const north = region.latitude + region.latitudeDelta / 2;
  const south = region.latitude - region.latitudeDelta / 2;
  const x = ((site.longitude - west) / region.longitudeDelta) * width;
  const y =
    ((mercatorY(north) - mercatorY(site.latitude)) /
      (mercatorY(north) - mercatorY(south))) *
    height;

  return { x, y };
}

function isPointForCoordinateUnsupported(error: unknown) {
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : '';
  return message.includes('pointForCoordinate not supported on this platform');
}

function MapDirectionButton({
  direction,
  disabled,
  onPress,
}: {
  direction: SiteDirection;
  disabled: boolean;
  onPress: () => void;
}) {
  const { label, icon } = DIRECTION_BUTTONS[direction];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={[
        styles.mapNavigationButton,
        disabled && styles.mapNavigationButtonDisabled,
      ]}
      onPress={onPress}
    >
      <Ionicons name={icon} size={21} color="#1672CE" />
    </Pressable>
  );
}

export default function CenterScreen() {
  const mapRef = useRef<MapView | null>(null);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const scrollOffsetY = useRef(0);
  const pendingSiteScroll = useRef(false);
  const [expansionProgress] = useState(() => new Animated.Value(0));
  const [siteFiltersVertical, setSiteFiltersVertical] = useState(false);
  const [siteNavigationOpen, setSiteNavigationOpen] = useState(false);
  const [screenSize, setScreenSize] = useState({ width: 0, height: 0 });
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const [mapLayout, setMapLayout] = useState({ x: 0, y: 0 });
  const [mapRegion, setMapRegion] = useState<Region | null>(null);
  const [holdingSiteId, setHoldingSiteId] = useState<number | null>(null);
  const [siteExpansion, setSiteExpansion] = useState<SiteExpansion | null>(null);
  const [markerDisplayPositions, setMarkerDisplayPositions] = useState<
    Record<number, MarkerDisplayPosition>
  >({});
  const [markerPositionError, setMarkerPositionError] = useState<string | null>(null);
  // El hook reúne los datos del centro, la selección y la lógica de los filtros.
  const {
    sites,
    site,
    statusFilter,
    loading,
    error,
    mapSites,
    visibleMapSites,
    directionalSites,
    invalidCoordinateCount,
    initialRegion,
    sensorCount,
    sensorCounts,
    selectSiteFromList,
    navigateSiteDirection,
    handleMapMarkerPress,
    handleMapRegionChangeComplete,
    toggleStatusFilter,
    clearSiteSelection,
    showAllSites,
  } = useCenterDashboard(mapRef);
  const activeSiteCount = sites.reduce(
    (count, currentSite) => count + (currentSite.active ? 1 : 0),
    0,
  );
  const selectSiteAndScroll = (selectSite: () => void) => {
    pendingSiteScroll.current = true;
    selectSite();
  };
  const selectSiteFromMap = (selectSite: () => void) => {
    pendingSiteScroll.current = false;
    selectSite();
  };
  const siteFilterOptions = [
    { id: 'all', label: 'Todos', selected: site === null, onPress: showAllSites },
    ...sites.map((item) => ({
      id: String(item.id),
      label: item.name,
      selected: site?.id === item.id,
      onPress: () => selectSiteAndScroll(() => selectSiteFromList(item.id)),
    })),
  ];

  const handleSiteLongPress = (siteId: number) => {
    const selectedSite = visibleMapSites.find((item) => item.id === siteId);
    if (!selectedSite) return;

    const markerPosition = markerDisplayPositions[siteId];
    const startExpansion = (centerX: number, centerY: number) => {
      const diameter = Math.ceil(Math.hypot(screenSize.width, screenSize.height) * 2);
      if (diameter <= 0) {
        router.push({
          pathname: '/site/[id]',
          params: { id: String(siteId) },
        });
        return;
      }

      expansionProgress.stopAnimation();
      expansionProgress.setValue(MARKER_HITBOX_SIZE / diameter);
      setSiteExpansion({ site: selectedSite, centerX, centerY, diameter });
      requestAnimationFrame(() => {
        Animated.timing(expansionProgress, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (!finished) return;
          router.push({
            pathname: '/site/[id]',
            params: { id: String(siteId) },
          });
          setTimeout(() => {
            setSiteExpansion(null);
            setHoldingSiteId(null);
          }, 800);
        });
      });
    };

    if (!markerPosition) {
      startExpansion(screenSize.width / 2, screenSize.height / 2);
      return;
    }

    startExpansion(
      mapLayout.x + markerPosition.left + MARKER_HITBOX_SIZE / 2,
      mapLayout.y -
        scrollOffsetY.current +
        markerPosition.top +
        MARKER_HITBOX_SIZE / 2,
    );
  };

  useEffect(() => {
    let active = true;

    const updateMarkerHitTargets = async () => {
      const map = mapRef.current;
      if (!map || !mapRegion || mapSize.width <= 0 || mapSize.height <= 0) return;

      setMarkerPositionError(null);
      const positions = await Promise.all(
        visibleMapSites.map(async (visibleSite) => {
          let point: { x: number; y: number };
          try {
            point = await map.pointForCoordinate({
              latitude: visibleSite.latitude,
              longitude: visibleSite.longitude,
            });
          } catch (caughtError) {
            if (!isPointForCoordinateUnsupported(caughtError)) {
              throw caughtError;
            }
            point = projectSitePosition(
              visibleSite,
              mapRegion,
              mapSize.width,
              mapSize.height,
            );
          }

          return { id: visibleSite.id, point };
        }),
      );

      if (!active) return;
      const nextPositions: Record<number, MarkerDisplayPosition> = {};
      positions.forEach(({ id, point }) => {
        const left = point.x - MARKER_HITBOX_SIZE / 2;
        const top = point.y - MARKER_ANCHOR_OFFSET;
        const hittable =
          left < mapSize.width &&
          left + MARKER_HITBOX_SIZE > 0 &&
          top < mapSize.height &&
          top + MARKER_HITBOX_SIZE > 0;
        nextPositions[id] = { left, top, hittable };
      });
      setMarkerDisplayPositions(nextPositions);
    };

    void updateMarkerHitTargets().catch((caughtError: unknown) => {
      if (active) {
        setMarkerPositionError(
          `No se pudieron preparar los marcadores para la pulsación larga: ${errorMessage(caughtError)}`,
        );
      }
    });

    return () => {
      active = false;
    };
  }, [mapRegion, mapSize, visibleMapSites]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View
        style={styles.screenFrame}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setScreenSize({ width, height });
        }}
      >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.content}
        onScroll={(event) => {
          scrollOffsetY.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>Centros</Text>
          <View
            accessibilityLabel={
              sites.length === 0 && loading
                ? 'Cargando centros activos'
                : `${activeSiteCount} centros activos`
            }
            style={styles.activeSiteCount}
          >
            <Text style={styles.activeSiteCountText}>
              {sites.length === 0 && loading
                ? '...'
                : `${activeSiteCount} ${activeSiteCount === 1 ? 'activo' : 'activos'}`}
            </Text>
          </View>
          <SignOutMenu />
        </View>

        <ErrorBanner message={error} />

        {/* Selector rápido para elegir un centro o volver a la vista general. */}
        <View style={styles.siteFilterHeader}>
          <Text style={styles.siteFilterHeading}>Seleccionar centro</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              siteFiltersVertical
                ? 'Mostrar centros en una fila'
                : 'Mostrar centros en una lista vertical'
            }
            accessibilityState={{ expanded: siteFiltersVertical }}
            onPress={() => setSiteFiltersVertical((current) => !current)}
            style={[styles.filter, styles.siteFilterLayoutToggle]}
          >
            <Text style={styles.siteFilterLayoutToggleText}>
              {siteFiltersVertical ? 'Ver en fila' : 'Ver en vertical'}
            </Text>
          </Pressable>
        </View>
        {siteFiltersVertical ? (
          <View style={styles.siteFiltersVertical}>
            {siteFilterOptions.map((option) => (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: option.selected }}
                style={[
                  styles.filter,
                  option.selected && styles.filterActive,
                ]}
                onPress={option.onPress}
              >
                <Text
                  style={[
                    styles.filterText,
                    option.selected && styles.filterTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.siteFilters}
          >
            {siteFilterOptions.map((option) => (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: option.selected }}
              style={[styles.filter, option.selected && styles.filterActive]}
              onPress={option.onPress}
            >
              <Text
                style={[
                  styles.filterText,
                  option.selected && styles.filterTextActive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
            ))}
          </ScrollView>
        )}

        <SiteStatusFilters
          sites={mapSites}
          selected={statusFilter}
          onSelect={toggleStatusFilter}
        />
        <Text style={[styles.sectionTitle, styles.sectionHeading]}>
          Mapa de centros de cultivo
        </Text>
        <Text style={styles.mapHint}>
          Mantén presionado un centro para ver sus sensores.
        </Text>

        {/* Mapa satelital con marcadores de color según el estado de cada centro. */}
        <View
          style={styles.map}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            const { x, y } = event.nativeEvent.layout;
            setMapSize({ width, height });
            setMapLayout({ x, y });
          }}
        >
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
              moveOnMarkerPress={false}
              onMapReady={() => {
                setMapRegion(initialRegion);
              }}
              onPress={(event) => {
                if (event.nativeEvent.action !== 'marker-press') clearSiteSelection();
              }}
              onRegionChangeComplete={(region) => {
                setMapRegion(region);
                handleMapRegionChangeComplete(region);
              }}
            >
              {visibleMapSites.map((item) => {
                const isSelected = site?.id === item.id;

                return (
                  <CenterMapMarker
                    key={item.id}
                    site={item}
                    selected={isSelected}
                    holding={holdingSiteId === item.id}
                    onPress={
                      markerDisplayPositions[item.id]?.hittable
                        ? undefined
                        : () =>
                            selectSiteFromMap(() =>
                              handleMapMarkerPress(item.id),
                            )
                    }
                  />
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
          {Platform.OS !== 'web' && initialRegion && (
            <View pointerEvents="box-none" style={styles.mapControls}>
              {siteNavigationOpen && (
                <View style={styles.mapNavigationPad}>
                  {MAP_NAVIGATION_ROWS.map((row, rowIndex) => (
                    <View key={rowIndex} style={styles.mapNavigationRow}>
                      {row.map((direction, columnIndex) =>
                        direction ? (
                          <MapDirectionButton
                            key={direction}
                            direction={direction}
                            disabled={!directionalSites[direction] || loading}
                            onPress={() =>
                              selectSiteFromMap(() =>
                                navigateSiteDirection(direction),
                              )
                            }
                          />
                        ) : (
                          <View
                            key={`spacer-${columnIndex}`}
                            style={styles.mapNavigationSpacer}
                          />
                        ),
                      )}
                    </View>
                  ))}
                </View>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  siteNavigationOpen
                    ? 'Ocultar navegación de centros'
                    : 'Mostrar navegación de centros'
                }
                accessibilityState={{ expanded: siteNavigationOpen }}
                onPress={() => setSiteNavigationOpen((isOpen) => !isOpen)}
                style={styles.mapNavigationToggle}
              >
                <Ionicons
                  name={siteNavigationOpen ? 'close' : 'swap-horizontal'}
                  size={22}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          )}
          {Platform.OS !== 'web' && initialRegion && (
            <View pointerEvents="box-none" style={styles.mapMarkerHitOverlay}>
              {visibleMapSites.map((item) => {
                const position = markerDisplayPositions[item.id];
                if (!position?.hittable) return null;

                return (
                  <MarkerHitTarget
                    key={item.id}
                    site={item}
                    style={[
                      styles.mapMarkerHitTarget,
                      { left: position.left, top: position.top },
                    ]}
                    onPress={() =>
                      selectSiteFromMap(() =>
                        handleMapMarkerPress(item.id),
                      )
                    }
                    onHoldStart={() => setHoldingSiteId(item.id)}
                    onHoldCancel={() =>
                      setHoldingSiteId((currentId) =>
                        currentId === item.id ? null : currentId,
                      )
                    }
                    onLongPress={() => handleSiteLongPress(item.id)}
                  />
                );
              })}
            </View>
          )}
          {site && initialRegion && Platform.OS !== 'web' && (
            <View
              pointerEvents="none"
              style={styles.selectedSiteMapCard}
            >
              <Text style={styles.selectedSiteMapName} numberOfLines={1}>
                {site.name}
              </Text>
              {site.area ? (
                <Text style={styles.selectedSiteMapArea} numberOfLines={1}>
                  {site.area}
                </Text>
              ) : null}
            </View>
          )}
        </View>
        <ErrorBanner message={markerPositionError} />
        {statusFilter !== null && visibleMapSites.length === 0 && (
          <Text style={styles.emptyFilterMessage}>No hay centros con este estado.</Text>
        )}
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
            {/* Resumen del centro y conteos de estado de sus sensores. */}
            <View
              style={styles.siteHeader}
              onLayout={(event) => {
                if (!pendingSiteScroll.current) return;
                pendingSiteScroll.current = false;
                const y = Math.max(0, event.nativeEvent.layout.y - 12);
                requestAnimationFrame(() =>
                  scrollViewRef.current?.scrollTo({ y, animated: true }),
                );
              }}
            >
              <View style={styles.siteTitleGroup}>
                <Text style={styles.siteName}>{site.name}</Text>
                <Text style={styles.siteArea}>{site.area}</Text>
              </View>
              <View style={styles.liveBadge}>
              </View>
            </View>

            <View style={styles.sensorStatsCard}>
              {SENSOR_SUMMARIES.map((summary, index) => {
                const count = summary.key === 'total'
                  ? sensorCount
                  : sensorCounts[summary.key];
                return (
                  <View
                    key={summary.key}
                    style={[
                      styles.sensorStatCell,
                      index < SENSOR_SUMMARIES.length - 1 &&
                        styles.sensorStatCellDivider,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statNumber,
                        'numberStyle' in summary ? summary.numberStyle : undefined,
                      ]}
                    >
                      {count}
                    </Text>
                    <Text
                      style={styles.statLabel}
                      numberOfLines={2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {summary.label}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver sensores del centro ${site.name}`}
              style={styles.button}
              onPress={() =>
                router.push({
                  pathname: '/site/[id]',
                  params: { id: String(site.id) },
                })
              }
            >
              <Text style={styles.buttonText}>Ver sensores</Text>
            </Pressable>

            {/* Abre el formulario de registro asociado al centro seleccionado. */}
            <Pressable
              style={styles.button}
              onPress={() =>
                router.push({
                  pathname: '/sensor/new_sensor',
                  params: { siteId: String(site.id), siteName: site.name },
                })
              }
            >
              <Text style={styles.buttonText}>Registrar nuevo sensor</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
      {siteExpansion && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.siteExpansion,
            {
              width: siteExpansion.diameter,
              height: siteExpansion.diameter,
              borderRadius: siteExpansion.diameter / 2,
              left: siteExpansion.centerX - siteExpansion.diameter / 2,
              top: siteExpansion.centerY - siteExpansion.diameter / 2,
              borderColor: getSiteMarkerColor(siteExpansion.site),
              transform: [{ scale: expansionProgress }],
            },
          ]}
        />
      )}
      </View>
    </SafeAreaView>
  );
}
