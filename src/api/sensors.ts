import { request } from '@/api/client';

export type SensorStatus = 'ok' | 'out_of_range' | 'no_data';
export type SensorPosition = 'jaula' | 'ponton';

export interface Sensor {
  id: number;
  site_id: number;
  medition: string;
  sensor_name: string;
  position: SensorPosition;
  depth: number;
  oxygen_min: number;
  oxygen_max: number;
  transmitting: boolean;
  status: SensorStatus;
  [key: string]: unknown;
}

export interface SensorFilters {
  site_id?: number;
  status?: SensorStatus;
  position?: SensorPosition;
  page?: number;
  page_size?: number;
}

export interface PaginatedSensors {
  data: Sensor[];
  meta: {
    totalCount: number;
    page: number;
    pageSize: number;
  };
}

/** Obtiene los datos necesarios para sensors. */
export async function getSensors(filters: SensorFilters = {}) {
  const params = new URLSearchParams();

  if (filters.site_id !== undefined) {
    params.set('site_id', String(filters.site_id));
  }
  if (filters.status) params.set('status', filters.status);
  if (filters.position) params.set('position', filters.position);
  if (filters.page !== undefined) params.set('page', String(filters.page));
  if (filters.page_size !== undefined) {
    params.set('page_size', String(filters.page_size));
  }

  const query = params.toString();
  return request<PaginatedSensors>(
    query ? `/sensors?${query}` : '/sensors',
    { method: 'GET' },
  );
}

/** Obtiene los datos necesarios para sensor. */
export async function getSensor(sensorId: number) {
  return request<Sensor>(`/sensors/${sensorId}`, { method: 'GET' });
}

export interface CreateSensorInput {
  site_id: number;
  sensor_name: string;
  position: SensorPosition;
  depth: number;
  oxygen_min: number;
  oxygen_max: number;
  medition?: string;
}

/** Crea el recurso indicado mediante sensor. */
export async function createSensor(input: CreateSensorInput) {
  return request<Sensor>('/sensors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}