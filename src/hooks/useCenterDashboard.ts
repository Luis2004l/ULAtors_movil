import { ApiError } from '@/api/client';
import { getSite, type Site } from '@/api/sites';
import { errorMessage } from '@/components/ErrorBanner';
import useSites from '@/hooks/useSites';
import {
  filterSitesByStatus,
  getSiteStatus,
  type SiteStatusFilter,
} from '@/components/SiteStatusFilters';
import {
  getBoundsRegion,
  getSiteMapBounds,
  hasValidCoordinates,
} from '@/hooks/mapUtils';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import MapView, { type Region } from 'react-native-maps';

// Traduce errores de API a mensajes visibles y conserva un texto local de respaldo.
function reportError(error: unknown, fallback: string, setError: (message: string) => void) {
  setError(error instanceof ApiError ? errorMessage(error) : fallback);
}

/** Configura el hook useCenterDashboard y expone su estado y acciones. */
export default function useCenterDashboard(
  mapRef: RefObject<MapView | null>,
) {
  // Estado del mapa, el centro seleccionado y sus conteos de sensores.
  const {
    sites,
    loading: sitesLoading,
    error: sitesError,
    load: loadSites,
  } = useSites();
  const [site, setSite] = useState<Site | null>(null);
  const [statusFilter, setStatusFilter] = useState<SiteStatusFilter | null>(null);
  const [selectionLoading, setSelectionLoading] = useState(false);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const selectionRequest = useRef(0);
  const loading = sitesLoading || selectionLoading;
  const error = selectionError ?? sitesError;

  const mapSites = useMemo(() => sites.filter(hasValidCoordinates), [sites]);
  const visibleMapSites = useMemo(
    () => filterSitesByStatus(mapSites, statusFilter),
    [mapSites, statusFilter],
  );
  const siteMapBounds = useMemo(() => getSiteMapBounds(mapSites), [mapSites]);
  const initialRegion = siteMapBounds ? getBoundsRegion(siteMapBounds) : null;

  /** Gestiona el evento asociado a map region change complete. */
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

  // Carga los centros compartidos con la pantalla principal.
  useEffect(() => {
    void loadSites();
  }, [loadSites]);

  // Carga el detalle del centro y descarta respuestas de selecciones anteriores.
  const selectSite = async (siteId: number) => {
    const requestId = ++selectionRequest.current;
    const cachedSite = sites.find((item) => item.id === siteId);
    if (cachedSite) setSite(cachedSite);
    setSelectionLoading(true);
    setSelectionError(null);
    try {
      const selected = await getSite(siteId);
      if (selectionRequest.current !== requestId) return;
      setSite({
        ...selected,
        sensors: selected.sensors ?? cachedSite?.sensors ?? [],
      });
    } catch (caughtError) {
      if (selectionRequest.current === requestId)
        reportError(caughtError, 'No se pudo cargar el centro.', setSelectionError);
    } finally {
      if (selectionRequest.current === requestId) setSelectionLoading(false);
    }
  };

  /** Gestiona el evento asociado a map marker press. */
  const handleMapMarkerPress = (siteId: number) => {
    void selectSite(siteId);
  };

  /** Selecciona site from list y actualiza la vista. */
  const selectSiteFromList = (siteId: number) => {
    void selectSite(siteId);
  };

  // Aplica el filtro agregado de centros y quita una selección que ya no coincide.
  const toggleStatusFilter = (status: SiteStatusFilter) => {
    const next = statusFilter === status ? null : status;
    setStatusFilter(next);
    selectionRequest.current += 1;
    setSelectionLoading(false);
    if (site && next !== null && getSiteStatus(site) !== next) {
      setSite(null);
    }
  };

  // Restablece el centro seleccionado y vuelve a mostrar el mapa completo.
  const clearSiteSelection = () => {
    selectionRequest.current += 1;
    setSite(null);
    setSelectionLoading(false);
    setSelectionError(null);
  };

  /** Muestra all sites en la interfaz. */
  const showAllSites = () => {
    clearSiteSelection();
    setStatusFilter(null);
    if (initialRegion) mapRef.current?.animateToRegion(initialRegion, 500);
  };

  // Expone datos ya preparados y acciones para que la pantalla solo renderice la UI.
  return {
    sites, site, statusFilter, loading, error, mapSites, visibleMapSites,
    invalidCoordinateCount: sites.length - mapSites.length, initialRegion,
    handleMapRegionChangeComplete,
    selectSite, selectSiteFromList, handleMapMarkerPress,
    toggleStatusFilter, clearSiteSelection, showAllSites,
  };
}
