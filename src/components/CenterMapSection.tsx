import type { Site } from '@/api/sites';
import {
  CenterMapMarker,
  MARKER_ANCHOR_OFFSET,
  MARKER_HITBOX_SIZE,
  MarkerHitTarget,
  type MarkerDisplayPosition,
} from '@/components/CenterMapMarkers';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import {
  getSiteMarkerColor,
  type SiteStatusFilter,
} from '@/components/SiteStatusFilters';
import styles from '@/components/centerScreenStyles';
import {
  isPointForCoordinateUnsupported,
  projectSitePosition,
} from '@/hooks/mapUtils';
import { router } from 'expo-router';
import { useEffect, useState, type RefObject } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Text,
  View,
} from 'react-native';
import MapView, { type Region } from 'react-native-maps';

interface SiteExpansion {
  site: Site;
  centerX: number;
  centerY: number;
  diameter: number;
}

interface CenterMapSectionProps {
  mapRef: RefObject<MapView | null>;
  scrollOffsetY: RefObject<number>;
  screenSize: { width: number; height: number };
  sites: Site[];
  site: Site | null;
  statusFilter: SiteStatusFilter | null;
  loading: boolean;
  visibleMapSites: Site[];
  invalidCoordinateCount: number;
  initialRegion: Region | null;
  onMapMarkerPress: (siteId: number) => void;
  onMapRegionChangeComplete: (region: Region) => void;
  onClearSiteSelection: () => void;
}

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

export default function CenterMapSection({
  mapRef,
  scrollOffsetY,
  screenSize,
  sites,
  site,
  statusFilter,
  loading,
  visibleMapSites,
  invalidCoordinateCount,
  initialRegion,
  onMapMarkerPress,
  onMapRegionChangeComplete,
  onClearSiteSelection,
}: CenterMapSectionProps) {
  const [expansionProgress] = useState(() => new Animated.Value(0));
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const [mapLayout, setMapLayout] = useState({ x: 0, y: 0 });
  const [mapRegion, setMapRegion] = useState<Region | null>(null);
  const [holdingSiteId, setHoldingSiteId] = useState<number | null>(null);
  const [siteExpansion, setSiteExpansion] = useState<SiteExpansion | null>(null);
  const [markerDisplayPositions, setMarkerDisplayPositions] = useState<
    Record<number, MarkerDisplayPosition>
  >({});
  const [markerPositionError, setMarkerPositionError] = useState<string | null>(null);

  const handleSiteLongPress = (siteId: number) => {
    const selectedSite = visibleMapSites.find((item) => item.id === siteId);
    if (!selectedSite) return;

    const markerPosition = markerDisplayPositions[siteId];
    const startExpansion = (centerX: number, centerY: number) => {
      const diameter = Math.ceil(
        Math.hypot(screenSize.width, screenSize.height) * 2,
      );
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
  }, [mapRef, mapRegion, mapSize, visibleMapSites]);

  return (
    <>
      <Text style={[styles.sectionTitle, styles.sectionHeading]}>
        Mapa de centros de cultivo
      </Text>
      <Text style={styles.mapHint}>
        Mantén presionado un centro para ver sus sensores.
      </Text>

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
            onMapReady={() => setMapRegion(initialRegion)}
            onPress={(event) => {
              if (event.nativeEvent.action !== 'marker-press') {
                onClearSiteSelection();
              }
            }}
            onRegionChangeComplete={(region) => {
              setMapRegion(region);
              onMapRegionChangeComplete(region);
            }}
          >
            {visibleMapSites.map((item) => (
              <CenterMapMarker
                key={item.id}
                site={item}
                selected={site?.id === item.id}
                holding={holdingSiteId === item.id}
                onPress={
                  markerDisplayPositions[item.id]?.hittable
                    ? undefined
                    : () => onMapMarkerPress(item.id)
                }
              />
            ))}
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
            onSitePress={onMapMarkerPress}
            onHoldStart={(siteId) => setHoldingSiteId(siteId)}
            onHoldCancel={(siteId) =>
              setHoldingSiteId((currentId) =>
                currentId === siteId ? null : currentId,
              )
            }
            onLongPress={handleSiteLongPress}
          />
        )}
        {site && initialRegion && Platform.OS !== 'web' && (
          <View pointerEvents="none" style={styles.selectedSiteMapCard}>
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
    </>
  );
}
