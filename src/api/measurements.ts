import { request } from '@/api/client';

export interface Measurement {
  id: number;
  sensor_id: number;
  site_id: number;
  medition: string;
  value: number;
  measured_at: string;
  [key: string]: unknown;
}

export interface MeasurementFilters {
  sensor_id?: number;
  site_id?: number;
  medition?: string;
  from?: string;
  to?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedMeasurements {
  data: Measurement[];
  meta: {
    totalCount: number;
    page: number;
    pageSize: number;
  };
}

export interface MeasurementsOverviewFilters {
  site_id: number;
  medition?: string;
  bucket?: 'hour' | 'day';
  days?: number;
  depths?: number[];
}

/** Obtiene los datos necesarios para measurements. */
export async function getMeasurements(
  filters: MeasurementFilters = {},
) {
  const params = new URLSearchParams();

  if (filters.sensor_id !== undefined) {
    params.set('sensor_id', String(filters.sensor_id));
  }
  if (filters.site_id !== undefined) {
    params.set('site_id', String(filters.site_id));
  }
  if (filters.medition) params.set('medition', filters.medition);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.page !== undefined) params.set('page', String(filters.page));
  if (filters.page_size !== undefined) {
    params.set('page_size', String(filters.page_size));
  }

  const query = params.toString();
  return request<PaginatedMeasurements>(
    query ? `/measurements?${query}` : '/measurements',
    { method: 'GET' },
  );
}

/** Obtiene los datos necesarios para measurements overview. */
export async function getMeasurementsOverview(
  filters: MeasurementsOverviewFilters,
) {
  const params = new URLSearchParams({
    site_id: String(filters.site_id),
  });

  if (filters.medition) params.set('medition', filters.medition);
  if (filters.bucket) params.set('bucket', filters.bucket);
  if (filters.days !== undefined) params.set('days', String(filters.days));
  if (filters.depths?.length) {
    params.set('depths', filters.depths.join(','));
  }

  return request<Record<string, unknown>>(
    `/measurements/overview?${params.toString()}`,
    { method: 'GET' },
  );
}
