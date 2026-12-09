import { ApiError } from '@/api/client';
import { getSensors, type Sensor } from '@/api/sensors';
import { getSite, getSites, type Site, type SiteSensor } from '@/api/sites';
import { errorMessage } from '@/components/ErrorBanner';
import {
  filterSitesByStatus,
  getSiteStatus,
  type SiteStatusFilter,
} from '@/components/SiteStatusFilters';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import MapView, { type Region } from 'react-native-maps';

// Descarta centros con coordenadas inválidas antes de calcular o dibujar el mapa.
function hasValidCoordinates(site: Site) {
  return Number.isFinite(site.latitude) && site.latitude >= -90 && site.latitude <= 90 &&
    Number.isFinite(site.longitude) && site.longitude >= -180 && site.longitude <= 180;
}

// Calcula el centro y el zoom inicial para encuadrar todos los centros válidos.
function getSitesRegion(sites: Site[]): Region | null {
  if (!sites.length) return null;

  const bounds = { minLatitude: Infinity, maxLatitude: -Infinity, minLongitude: Infinity, maxLongitude: -Infinity };
  for (const { latitude, longitude } of sites) {
    bounds.minLatitude = Math.min(bounds.minLatitude, latitude);
    bounds.maxLatitude = Math.max(bounds.maxLatitude, latitude);
    bounds.minLongitude = Math.min(bounds.minLongitude, longitude);
    bounds.maxLongitude = Math.max(bounds.maxLongitude, longitude);
  }
  const aspectRatio = 1.35;
  const delta = Math.max(
    bounds.maxLatitude - bounds.minLatitude,
    (bounds.maxLongitude - bounds.minLongitude) / aspectRatio,
    0.06,
  );

  return {
    latitude: (bounds.minLatitude + bounds.maxLatitude) / 2,
    longitude: (bounds.minLongitude + bounds.maxLongitude) / 2,
    latitudeDelta: Math.min(180, delta * 2),
    longitudeDelta: Math.min(360, delta * aspectRatio * 1.3),
  };
}

// Traduce errores de API a mensajes visibles y conserva un texto local de respaldo.
function reportError(error: unknown, fallback: string, setError: (message: string) => void) {
  setError(error instanceof ApiError ? errorMessage(error) : fallback);
}

export default function useCenterDashboard(
  mapRef: RefObject<MapView | null>,
) {
  // Estado compartido entre el mapa, el centro seleccionado y los gráficos.
  const [sites, setSites] = useState<Site[]>([]);
  const [site, setSite] = useState<Site | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<SiteSensor | null>(null);
  const [statusFilter, setStatusFilter] = useState<SiteStatusFilter | null>(null);
  const [sensorStatusFilter, setSensorStatusFilter] =
    useState<SiteSensor['status'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const selectionRequest = useRef(0);
  const lastMarkerTap = useRef<number | null>(null);

  const mapSites = useMemo(() => sites.filter(hasValidCoordinates), [sites]);
  const visibleMapSites = useMemo(
    () => filterSitesByStatus(mapSites, statusFilter),
    [mapSites, statusFilter],
  );
  const initialRegion = useMemo(() => getSitesRegion(mapSites), [mapSites]);

  // Carga los centros, completa sensores faltantes y selecciona el primer centro.
  useEffect(() => {
    const requestId = selectionRequest.current;
    const load = async () => {
      try {
        const result = await getSites({ active: true, page: 1, page_size: 100 });
        let allSensors: Sensor[] = [];

        if (result.data.some((item) => !Array.isArray(item.sensors))) {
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
        const sitesWithSensors = result.data.map((item) => ({
          ...item,
          sensors: item.sensors ?? sensorsBySite.get(item.id) ?? [],
        }));

        setSites(sitesWithSensors);
        if (sitesWithSensors[0]) {
          const firstSite = await getSite(sitesWithSensors[0].id);
          if (selectionRequest.current === requestId) {
            setSite(firstSite);
            setSelectedSensor(firstSite.sensors?.[0] ?? null);
          }
        }
      } catch (caughtError) {
        if (selectionRequest.current === requestId)
          reportError(caughtError, 'No se pudieron cargar los centros y los estados de sus sensores.', setError);
      } finally {
        if (selectionRequest.current === requestId) setLoading(false);
      }
    };
    void load();
  }, []);

  // Ajusta la cámara del mapa al centro solicitado.
  const focusSiteOnMap = (siteId: number) => {
    const selected = mapSites.find((item) => item.id === siteId);
    if (selected) {
      mapRef.current?.animateToRegion(
        {
          latitude: selected.latitude,
          longitude: selected.longitude,
          latitudeDelta: 0.06,
          longitudeDelta: 0.06,
        },
        500,
      );
    }
  };

  // Carga el detalle del centro y descarta respuestas de selecciones anteriores.
  const selectSite = async (siteId: number, focusMap = true) => {
    const requestId = ++selectionRequest.current;
    if (focusMap) focusSiteOnMap(siteId);
    setLoading(true);
    setError(null);
    try {
      const selected = await getSite(siteId);
      if (selectionRequest.current !== requestId) return;
      setSite(selected);
      setSelectedSensor(selected.sensors?.[0] ?? null);
    } catch (caughtError) {
      if (selectionRequest.current === requestId)
        reportError(caughtError, 'No se pudo cargar el centro.', setError);
    } finally {
      if (selectionRequest.current === requestId) setLoading(false);
    }
  };

  // El primer toque selecciona el centro; otro toque en el mismo marcador lo acerca.
  const handleMapMarkerPress = (siteId: number) => {
    if (lastMarkerTap.current === siteId) return focusSiteOnMap(siteId);
    lastMarkerTap.current = siteId;
    void selectSite(siteId, false);
  };

  const selectSiteFromList = (siteId: number) => {
    lastMarkerTap.current = null;
    void selectSite(siteId);
  };

  // Aplica el filtro agregado de centros y quita una selección que ya no coincide.
  const toggleStatusFilter = (status: SiteStatusFilter) => {
    const next = statusFilter === status ? null : status;
    setStatusFilter(next);
    selectionRequest.current += 1;
    lastMarkerTap.current = null;
    setLoading(false);
    if (site && next !== null && getSiteStatus(site) !== next) {
      setSite(null);
      setSelectedSensor(null);
    }
    if (initialRegion) mapRef.current?.animateToRegion(initialRegion, 500);
  };

  // Restablece el centro seleccionado y vuelve a mostrar el mapa completo.
  const clearSiteSelection = () => {
    selectionRequest.current += 1;
    lastMarkerTap.current = null;
    setSite(null);
    setSelectedSensor(null);
    setLoading(false);
    setError(null);
    if (initialRegion) mapRef.current?.animateToRegion(initialRegion, 500);
  };

  // Alterna el filtro de sensores y limpia la selección si queda oculta.
  const toggleSensorStatusFilter = (status: SiteSensor['status']) => {
    const next = sensorStatusFilter === status ? null : status;
    setSensorStatusFilter(next);
    if (selectedSensor && next !== null && selectedSensor.status !== next) {
      setSelectedSensor(null);
    }
  };

  const sensors = site?.sensors ?? [];
  // Resume conteos, profundidad máxima y posición en un solo recorrido.
  const summary = sensors.reduce(
    (result, sensor) => {
      result.counts[sensor.status]++;
      result.maxDepth = Math.max(result.maxDepth, sensor.depth);
      (sensor.position === 'jaula' ? result.cageSensors : result.pontoonSensors).push(sensor);
      return result;
    },
    {
      counts: { ok: 0, out_of_range: 0, no_data: 0 },
      maxDepth: 0,
      cageSensors: [] as SiteSensor[],
      pontoonSensors: [] as SiteSensor[],
    },
  );
  const depthScale = Math.max(20, Math.ceil(summary.maxDepth / 5) * 5);
  const filterSensors = (list: SiteSensor[]) =>
    sensorStatusFilter
      ? list.filter((sensor) => sensor.status === sensorStatusFilter)
      : list;

  // Expone datos ya preparados y acciones para que la pantalla solo renderice la UI.
  return {
    sites, site, selectedSensor, setSelectedSensor, statusFilter, sensorStatusFilter,
    setSensorStatusFilter, loading, error, mapSites, visibleMapSites,
    invalidCoordinateCount: sites.length - mapSites.length, initialRegion, sensors,
    sensorCounts: summary.counts, depthScale,
    cageSensors: summary.cageSensors, pontoonSensors: summary.pontoonSensors,
    visibleCageSensors: filterSensors(summary.cageSensors),
    visiblePontoonSensors: filterSensors(summary.pontoonSensors),
    focusSiteOnMap, selectSite, selectSiteFromList, handleMapMarkerPress,
    toggleStatusFilter, clearSiteSelection, toggleSensorStatusFilter,
  };
}
