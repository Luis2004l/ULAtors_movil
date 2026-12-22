import { ApiError } from '@/api/client';
import { getSensors, type Sensor } from '@/api/sensors';
import { getSites, type Site } from '@/api/sites';
import { errorMessage } from '@/components/ErrorBanner';
import { useCallback, useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 100;

async function getAllSites() {
  const firstPage = await getSites({ page: 1, page_size: PAGE_SIZE });
  const allSites = [...firstPage.data];

  for (let page = 2; allSites.length < firstPage.meta.totalCount; page += 1) {
    const result = await getSites({ page, page_size: PAGE_SIZE });
    if (!result.data.length) {
      throw new Error('No se pudieron cargar todos los centros.');
    }
    allSites.push(...result.data);
  }

  return allSites;
}

async function getAllSensors() {
  const firstPage = await getSensors({ page: 1, page_size: PAGE_SIZE });
  const allSensors: Sensor[] = [...firstPage.data];

  for (let page = 2; allSensors.length < firstPage.meta.totalCount; page += 1) {
    const result = await getSensors({ page, page_size: PAGE_SIZE });
    if (!result.data.length) {
      throw new Error('No se pudieron cargar todos los sensores.');
    }
    allSensors.push(...result.data);
  }

  return allSensors;
}

/** Carga todos los centros y completa los sensores que no vienen incluidos. */
export default function useSites() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const allSites = await getAllSites();
      let allSensors: Sensor[] = [];

      if (allSites.some((site) => !Array.isArray(site.sensors))) {
        allSensors = await getAllSensors();
      }

      const sensorsBySite = new Map<number, Sensor[]>();
      allSensors.forEach((sensor) => {
        const sensors = sensorsBySite.get(sensor.site_id) ?? [];
        sensors.push(sensor);
        sensorsBySite.set(sensor.site_id, sensors);
      });

      const sitesWithSensors = allSites.map((site) => ({
        ...site,
        sensors: site.sensors ?? sensorsBySite.get(site.id) ?? [],
      }));

      if (mounted.current && requestId.current === currentRequestId) {
        setSites(sitesWithSensors);
      }
    } catch (caughtError) {
      if (mounted.current && requestId.current === currentRequestId) {
        setError(
          caughtError instanceof ApiError
            ? errorMessage(caughtError)
            : 'No se pudieron cargar los centros y sus sensores.',
        );
      }
    } finally {
      if (mounted.current && requestId.current === currentRequestId) {
        setLoading(false);
      }
    }
  }, []);

  return { sites, loading, error, load };
}
