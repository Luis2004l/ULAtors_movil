<<<<<<< HEAD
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
import {
  isPointForCoordinateUnsupported,
  projectSitePosition,
} from '@/hooks/mapUtils';
import useCenterDashboard from '@/hooks/useCenterDashboard';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
=======
import CenterMapSection from '@/components/CenterMapSection';
import styles from '@/components/centerScreenStyles';
import { ErrorBanner } from '@/components/ErrorBanner';
import SignOutMenu from '@/components/SignOutMenu';
import { SiteStatusFilters } from '@/components/SiteStatusFilters';
import useCenterDashboard from '@/hooks/useCenterDashboard';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
>>>>>>> prototipo
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
<<<<<<< HEAD
import MapView, { type Region } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SiteExpansion {
  site: Site;
  centerX: number;
  centerY: number;
  diameter: number;
}

/** Renderiza el componente MapMarkerHitTargetsOverlay. */
function MapMarkerHitTargetsOverlay({
  visibleMapSites,
  markerDisplayPositions,
  onSitePress,
  onHoldStart,
  onHoldCancel,
  onLongPress,
}: {
  visibleMapSites: Site[];
  markerDisplayPositions: Record<number, MarkerDisplayPosition>;
  onSitePress: (siteId: number) => void;
  onHoldStart: (siteId: number) => void;
  onHoldCancel: (siteId: number) => void;
  onLongPress: (siteId: number) => void;
}) {
  return (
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
            onPress={() => onSitePress(item.id)}
            onHoldStart={() => onHoldStart(item.id)}
            onHoldCancel={() => onHoldCancel(item.id)}
            onLongPress={() => onLongPress(item.id)}
          />
        );
      })}
    </View>
  );
}

=======
import MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

>>>>>>> prototipo
/** Renderiza el componente CenterScreen. */
export default function CenterScreen() {
  const mapRef = useRef<MapView | null>(null);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const scrollOffsetY = useRef(0);
  const pendingSiteScroll = useRef(false);
<<<<<<< HEAD
  const [expansionProgress] = useState(() => new Animated.Value(0));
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
=======
  const [screenSize, setScreenSize] = useState({ width: 0, height: 0 });
>>>>>>> prototipo
  // El hook reúne los datos del centro, la selección y la lógica de los filtros.
  const {
    sites,
    site,
    statusFilter,
    loading,
    error,
    mapSites,
    visibleMapSites,
    invalidCoordinateCount,
    initialRegion,
    selectSiteFromList,
    handleMapMarkerPress,
    handleMapRegionChangeComplete,
    toggleStatusFilter,
    clearSiteSelection,
    showAllSites,
  } = useCenterDashboard(mapRef);
<<<<<<< HEAD
  const activeSiteCount = sites.reduce(
    (count, currentSite) => count + (currentSite.active ? 1 : 0),
    0,
  );
=======
>>>>>>> prototipo
  /** Selecciona site and scroll y actualiza la vista. */
  const selectSiteAndScroll = (selectSite: () => void) => {
    pendingSiteScroll.current = true;
    selectSite();
  };
  /** Selecciona site from map y actualiza la vista. */
  const selectSiteFromMap = (selectSite: () => void) => {
    pendingSiteScroll.current = false;
    selectSite();
  };
  const [searchQuery, setSearchQuery] = useState('');
  const siteFilterOptions = [
    { id: 'all', label: 'Todos', selected: site === null, onPress: showAllSites },
    ...sites.map((item) => ({
      id: String(item.id),
      label: item.name,
      selected: site?.id === item.id,
      onPress: () => selectSiteAndScroll(() => selectSiteFromList(item.id)),
    })),
  ];
  const filteredSiteOptions = siteFilterOptions.filter((option) =>
    option.label.toLowerCase().includes(searchQuery.toLowerCase()),
  );
<<<<<<< HEAD
  const filteredMapSites = site
    ? visibleMapSites.filter((item) => item.id === site.id)
    : visibleMapSites;

  /** Gestiona el evento asociado a site long press. */
  const handleSiteLongPress = (siteId: number) => {
    const selectedSite = visibleMapSites.find((item) => item.id === siteId);
    if (!selectedSite) return;

    const markerPosition = markerDisplayPositions[siteId];
    /** Ejecuta la lógica de start expansion. */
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

    /** Ejecuta la lógica de update marker hit targets. */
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
=======
>>>>>>> prototipo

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
          
          <SignOutMenu />
        </View>

        <ErrorBanner message={error} />

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#69727C" />
          <TextInput
            placeholder="Buscar centros"
            placeholderTextColor="#9AA5B1"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              onPress={() => setSearchQuery('')}
              style={styles.searchClearButton}
            >
              <Text style={styles.searchClearText}>×</Text>
            </Pressable>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.siteFilters}
        >
          {filteredSiteOptions.map((option) => (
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

        <SiteStatusFilters
          sites={mapSites}
          selected={statusFilter}
          onSelect={toggleStatusFilter}
        />
<<<<<<< HEAD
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
            <MapMarkerHitTargetsOverlay
              visibleMapSites={visibleMapSites}
              markerDisplayPositions={markerDisplayPositions}
              onSitePress={(siteId) =>
                selectSiteFromMap(() => handleMapMarkerPress(siteId))
              }
              onHoldStart={(siteId) => setHoldingSiteId(siteId)}
              onHoldCancel={(siteId) =>
                setHoldingSiteId((currentId) =>
                  currentId === siteId ? null : currentId,
                )
              }
              onLongPress={(siteId) => handleSiteLongPress(siteId)}
            />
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
=======
        <CenterMapSection
          mapRef={mapRef}
          scrollOffsetY={scrollOffsetY}
          screenSize={screenSize}
          sites={sites}
          site={site}
          statusFilter={statusFilter}
          loading={loading}
          visibleMapSites={visibleMapSites}
          invalidCoordinateCount={invalidCoordinateCount}
          initialRegion={initialRegion}
          onMapMarkerPress={(siteId) =>
            selectSiteFromMap(() => handleMapMarkerPress(siteId))
          }
          onMapRegionChangeComplete={handleMapRegionChangeComplete}
          onClearSiteSelection={clearSiteSelection}
        />
>>>>>>> prototipo

        {loading ? (
          <ActivityIndicator size="large" color="#1672CE" style={styles.loader} />
        ) : site ? (
          <>
            {/* Resumen del centro. */}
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
            </View>

            <View style={styles.actionButtons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver sensores del centro ${site.name}`}
                style={styles.actionButtonOutline}
                onPress={() =>
                  router.push({
                    pathname: '/site/[id]',
                    params: { id: String(site.id) },
                  })
                }
              >
                <Text style={styles.actionButtonTextOutline}>Ver sensores</Text>
              </Pressable>

              {/* Abre el formulario de registro asociado al centro seleccionado. */}
              <Pressable
                accessibilityRole="button"
                style={styles.actionButtonSolid}
                onPress={() =>
                  router.push({
                    pathname: '/sensor/new_sensor',
                    params: { siteId: String(site.id), siteName: site.name },
                  })
                }
              >
                <Text style={styles.actionButtonTextSolid}>Registrar nuevo sensor</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
<<<<<<< HEAD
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
=======
>>>>>>> prototipo
      </View>
    </SafeAreaView>
  );
}
