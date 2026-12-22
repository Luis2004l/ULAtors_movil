import { ApiError } from '@/api/client';
<<<<<<< HEAD
import { getSensors, type Sensor } from '@/api/sensors';
import { getSite, getSites, type Site } from '@/api/sites';
import { errorMessage } from '@/components/ErrorBanner';
=======
import { getSite, type Site } from '@/api/sites';
import { errorMessage } from '@/components/ErrorBanner';
import useSites from '@/hooks/useSites';
>>>>>>> prototipo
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

<<<<<<< HEAD
/** Obtiene los datos necesarios para all sites. */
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

=======
>>>>>>> prototipo
// Traduce errores de API a mensajes visibles y conserva un texto local de respaldo.
function reportError(error: unknown, fallback: string, setError: (message: string) => void) {
  setError(error instanceof ApiError ? errorMessage(error) : fallback);
}

/** Configura el hook useCenterDashboard y expone su estado y acciones. */
export default function useCenterDashboard(
  mapRef: RefObject<MapView | null>,
) {
  // Estado del mapa, el centro seleccionado y sus conteos de sensores.
<<<<<<< HEAD
  const [sites, setSites] = useState<Site[]>([]);
  const [site, setSite] = useState<Site | null>(null);
  const [statusFilter, setStatusFilter] = useState<SiteStatusFilter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const selectionRequest = useRef(0);
=======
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
>>>>>>> prototipo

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

<<<<<<< HEAD
  // Carga los centros y completa sensores faltantes para calcular sus estados.
  useEffect(() => {
    const requestId = selectionRequest.current;
    let active = true;
    /** Ejecuta la lógica de load. */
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
=======
  // Carga los centros compartidos con la pantalla principal.
  useEffect(() => {
    void loadSites();
  }, [loadSites]);
>>>>>>> prototipo

  // Carga el detalle del centro y descarta respuestas de selecciones anteriores.
  const selectSite = async (siteId: number) => {
    const requestId = ++selectionRequest.current;
    const cachedSite = sites.find((item) => item.id === siteId);
    if (cachedSite) setSite(cachedSite);
<<<<<<< HEAD
    setLoading(true);
    setError(null);
=======
    setSelectionLoading(true);
    setSelectionError(null);
>>>>>>> prototipo
    try {
      const selected = await getSite(siteId);
      if (selectionRequest.current !== requestId) return;
      setSite({
        ...selected,
        sensors: selected.sensors ?? cachedSite?.sensors ?? [],
      });
    } catch (caughtError) {
      if (selectionRequest.current === requestId)
<<<<<<< HEAD
        reportError(caughtError, 'No se pudo cargar el centro.', setError);
    } finally {
      if (selectionRequest.current === requestId) setLoading(false);
=======
        reportError(caughtError, 'No se pudo cargar el centro.', setSelectionError);
    } finally {
      if (selectionRequest.current === requestId) setSelectionLoading(false);
>>>>>>> prototipo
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
<<<<<<< HEAD
    setLoading(false);
=======
    setSelectionLoading(false);
>>>>>>> prototipo
    if (site && next !== null && getSiteStatus(site) !== next) {
      setSite(null);
    }
  };

  // Restablece el centro seleccionado y vuelve a mostrar el mapa completo.
  const clearSiteSelection = () => {
    selectionRequest.current += 1;
    setSite(null);
<<<<<<< HEAD
    setLoading(false);
    setError(null);
=======
    setSelectionLoading(false);
    setSelectionError(null);
>>>>>>> prototipo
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
