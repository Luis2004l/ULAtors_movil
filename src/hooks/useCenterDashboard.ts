import { ApiError } from '@/api/client';
import { getSensors, type Sensor } from '@/api/sensors';
import { getSite, getSites, type Site } from '@/api/sites';
import { errorMessage } from '@/components/ErrorBanner';
import {
  filterSitesByStatus,
  getSensorStatus,
  getSiteStatus,
  type SiteStatusFilter,
} from '@/components/SiteStatusFilters';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import MapView, { type Region } from 'react-native-maps';

const SOUTH_AMERICA_BOUNDS = {
  north: 15,
  south: -60,
  west: -90,
  east: -25,
};
const SITE_BOUNDS_PADDING_RATIO = 2.0;
const MIN_SITE_BOUNDS_PADDING = 1.0;

interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

type SiteDirection = 'up' | 'down' | 'left' | 'right';
type DirectionalSites = Record<SiteDirection, Site | null>;

async function getAllSites() {
  const pageSize = 100;
  const firstPage = await getSites({ page: 1, page_size: pageSize });
  const allSites = [...firstPage.data];

  for (let page = 2; allSites.length < firstPage.meta.totalCount; page += 1) {
    const result = await getSites({ page, page_size: pageSize });
    if (!result.data.length) {
      throw new Error('No se pudieron cargar todos los centros.');
    }
    allSites.push(...result.data);
  }

  return allSites;
}

function getSiteMapBounds(sites: Site[]): MapBounds | null {
  if (!sites.length) return null;

  const coordinates = sites.reduce(
    (bounds, site) => ({
      north: Math.max(bounds.north, site.latitude),
      south: Math.min(bounds.south, site.latitude),
      east: Math.max(bounds.east, site.longitude),
      west: Math.min(bounds.west, site.longitude),
    }),
    {
      north: -Infinity,
      south: Infinity,
      east: -Infinity,
      west: Infinity,
    },
  );
  const latitudePadding = Math.max(
    (coordinates.north - coordinates.south) * SITE_BOUNDS_PADDING_RATIO,
    MIN_SITE_BOUNDS_PADDING,
  );
  const longitudePadding = Math.max(
    (coordinates.east - coordinates.west) * SITE_BOUNDS_PADDING_RATIO,
    MIN_SITE_BOUNDS_PADDING,
  );

  const bounds = {
    north: Math.min(SOUTH_AMERICA_BOUNDS.north, coordinates.north + latitudePadding),
    south: Math.max(SOUTH_AMERICA_BOUNDS.south, coordinates.south - latitudePadding),
    east: Math.min(SOUTH_AMERICA_BOUNDS.east, coordinates.east + longitudePadding),
    west: Math.max(SOUTH_AMERICA_BOUNDS.west, coordinates.west - longitudePadding),
  };

  return bounds.north > bounds.south && bounds.east > bounds.west
    ? bounds
    : SOUTH_AMERICA_BOUNDS;
}

function getBoundsRegion(bounds: MapBounds): Region {
  return {
    latitude: (bounds.north + bounds.south) / 2,
    longitude: (bounds.east + bounds.west) / 2,
    latitudeDelta: bounds.north - bounds.south,
    longitudeDelta: bounds.east - bounds.west,
  };
}

// Descarta centros con coordenadas inválidas antes de calcular o dibujar el mapa.
function hasValidCoordinates(site: Site) {
  return Number.isFinite(site.latitude) && site.latitude >= -90 && site.latitude <= 90 &&
    Number.isFinite(site.longitude) && site.longitude >= -180 && site.longitude <= 180;
}

function getDirectionalSites(site: Site | null, candidates: Site[]): DirectionalSites {
  const directionalSites: DirectionalSites = {
    up: null,
    down: null,
    left: null,
    right: null,
  };
  if (!site || !hasValidCoordinates(site)) return directionalSites;

  const distances: Record<SiteDirection, number> = {
    up: Infinity,
    down: Infinity,
    left: Infinity,
    right: Infinity,
  };

  candidates.forEach((candidate) => {
    if (candidate.id === site.id) return;

    const east = (candidate.longitude - site.longitude) *
      Math.cos(((site.latitude + candidate.latitude) / 2) * Math.PI / 180);
    const north = candidate.latitude - site.latitude;
    const distance = east ** 2 + north ** 2;
    const directions: [SiteDirection, boolean][] = [
      ['up', north > 0 && north >= Math.abs(east)],
      ['down', north < 0 && -north >= Math.abs(east)],
      ['left', east < 0 && -east >= Math.abs(north)],
      ['right', east > 0 && east >= Math.abs(north)],
    ];

    directions.forEach(([direction, isInDirection]) => {
      if (isInDirection && distance < distances[direction]) {
        distances[direction] = distance;
        directionalSites[direction] = candidate;
      }
    });
  });

  return directionalSites;
}

// Traduce errores de API a mensajes visibles y conserva un texto local de respaldo.
function reportError(error: unknown, fallback: string, setError: (message: string) => void) {
  setError(error instanceof ApiError ? errorMessage(error) : fallback);
}

export default function useCenterDashboard(
  mapRef: RefObject<MapView | null>,
) {
  // Estado del mapa, el centro seleccionado y sus conteos de sensores.
  const [sites, setSites] = useState<Site[]>([]);
  const [site, setSite] = useState<Site | null>(null);
  const [statusFilter, setStatusFilter] = useState<SiteStatusFilter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const selectionRequest = useRef(0);

  const mapSites = useMemo(() => sites.filter(hasValidCoordinates), [sites]);
  const visibleMapSites = useMemo(
    () => filterSitesByStatus(mapSites, statusFilter),
    [mapSites, statusFilter],
  );
  const directionalSites = useMemo(
    () => getDirectionalSites(site, visibleMapSites),
    [site, visibleMapSites],
  );
  const siteMapBounds = useMemo(() => getSiteMapBounds(mapSites), [mapSites]);
  const initialRegion = siteMapBounds ? getBoundsRegion(siteMapBounds) : null;

  const handleMapRegionChangeComplete = (region: Region) => {
    if (!siteMapBounds) return;

    const maxLatitudeDelta = siteMapBounds.north - siteMapBounds.south;
    const maxLongitudeDelta = siteMapBounds.east - siteMapBounds.west;
    const scale = Math.min(
      1,
      maxLatitudeDelta / region.latitudeDelta,
      maxLongitudeDelta / region.longitudeDelta,
    );
    const latitudeDelta = region.latitudeDelta * scale;
    const longitudeDelta = region.longitudeDelta * scale;
    const boundedRegion: Region = {
      ...region,
      latitude: Math.min(
        Math.max(
          region.latitude,
          siteMapBounds.south + latitudeDelta / 2,
        ),
        siteMapBounds.north - latitudeDelta / 2,
      ),
      longitude: Math.min(
        Math.max(
          region.longitude,
          siteMapBounds.west + longitudeDelta / 2,
        ),
        siteMapBounds.east - longitudeDelta / 2,
      ),
      latitudeDelta,
      longitudeDelta,
    };
    const regionChanged =
      Math.abs(region.latitude - boundedRegion.latitude) > 0.0001 ||
      Math.abs(region.longitude - boundedRegion.longitude) > 0.0001 ||
      Math.abs(region.latitudeDelta - boundedRegion.latitudeDelta) > 0.0001 ||
      Math.abs(region.longitudeDelta - boundedRegion.longitudeDelta) > 0.0001;

    if (regionChanged) mapRef.current?.animateToRegion(boundedRegion, 250);
  };

  // Carga los centros y completa sensores faltantes para calcular sus estados.
  useEffect(() => {
    const requestId = selectionRequest.current;
    let active = true;
    const load = async () => {
      try {
        const allSites = await getAllSites();
        let allSensors: Sensor[] = [];

        if (allSites.some((item) => !Array.isArray(item.sensors))) {
          for (let page = 1, total = Infinity; allSensors.length < total; page++) {
            const response = await getSensors({ page, page_size: 100 });
            allSensors.push(...response.data);
            total = response.meta.totalCount;
            if (!response.data.length && allSensors.length < total) {
              throw new Error('No se pudieron cargar todos los estados de sensores.');
            }
          }
        }

        const sensorsBySite = new Map<number, Sensor[]>();
        allSensors.forEach((sensor) => {
          const sensors = sensorsBySite.get(sensor.site_id) ?? [];
          sensors.push(sensor);
          sensorsBySite.set(sensor.site_id, sensors);
        });
        const sitesWithSensors = allSites.map((item) => ({
          ...item,
          sensors: item.sensors ?? sensorsBySite.get(item.id) ?? [],
        }));

        if (active) setSites(sitesWithSensors);
      } catch (caughtError) {
        if (active && selectionRequest.current === requestId) {
          reportError(caughtError, 'No se pudieron cargar los centros y los estados de sus sensores.', setError);
        }
      } finally {
        if (active && selectionRequest.current === requestId) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // Carga el detalle del centro y descarta respuestas de selecciones anteriores.
  const selectSite = async (siteId: number) => {
    const requestId = ++selectionRequest.current;
    const cachedSite = sites.find((item) => item.id === siteId);
    if (cachedSite) setSite(cachedSite);
    setLoading(true);
    setError(null);
    try {
      const selected = await getSite(siteId);
      if (selectionRequest.current !== requestId) return;
      setSite({
        ...selected,
        sensors: selected.sensors ?? cachedSite?.sensors ?? [],
      });
    } catch (caughtError) {
      if (selectionRequest.current === requestId)
        reportError(caughtError, 'No se pudo cargar el centro.', setError);
    } finally {
      if (selectionRequest.current === requestId) setLoading(false);
    }
  };

  const handleMapMarkerPress = (siteId: number) => {
    void selectSite(siteId);
  };

  const selectSiteFromList = (siteId: number) => {
    void selectSite(siteId);
  };

  const navigateSiteDirection = (direction: SiteDirection) => {
    const destination = directionalSites[direction];
    if (destination) void selectSite(destination.id);
  };

  // Aplica el filtro agregado de centros y quita una selección que ya no coincide.
  const toggleStatusFilter = (status: SiteStatusFilter) => {
    const next = statusFilter === status ? null : status;
    setStatusFilter(next);
    selectionRequest.current += 1;
    setLoading(false);
    if (site && next !== null && getSiteStatus(site) !== next) {
      setSite(null);
    }
  };

  // Restablece el centro seleccionado y vuelve a mostrar el mapa completo.
  const clearSiteSelection = () => {
    selectionRequest.current += 1;
    setSite(null);
    setLoading(false);
    setError(null);
  };

  const showAllSites = () => {
    clearSiteSelection();
    setStatusFilter(null);
    if (initialRegion) mapRef.current?.animateToRegion(initialRegion, 500);
  };

  const sensors = site?.sensors ?? [];
  const sensorCounts = sensors.reduce(
    (counts, sensor) => {
      counts[getSensorStatus(sensor)] += 1;
      return counts;
    },
    { ok: 0, out_of_range: 0, disconnected: 0 },
  );

  // Expone datos ya preparados y acciones para que la pantalla solo renderice la UI.
  return {
    sites, site, statusFilter, loading, error, mapSites, visibleMapSites,
    directionalSites, invalidCoordinateCount: sites.length - mapSites.length, initialRegion,
    sensorCount: sensors.length, sensorCounts,
    handleMapRegionChangeComplete,
    selectSite, selectSiteFromList, handleMapMarkerPress, navigateSiteDirection,
    toggleStatusFilter, clearSiteSelection, showAllSites,
  };
}
