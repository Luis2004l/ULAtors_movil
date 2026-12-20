import type { Sensor, SensorStatus } from '@/api/sensors';

export type SensorStatusKey = SensorStatus | 'disconnected';

export type SensorStatusInfo = [string, string, string];

export const SENSOR_STATUS: Record<SensorStatusKey, SensorStatusInfo> = {
  ok: ['En línea', '#DCFCE7', '#15803D'],
  out_of_range: ['Fuera de rango', '#FEF3C7', '#B45309'],
  no_data: ['Sin datos', '#FCE7EF', '#BE185D'],
  disconnected: ['Desconectado', '#FEE2E2', '#B91C1C'],
};

/** Obtiene los datos necesarios para sensor status info. */
export function getSensorStatusInfo(
  sensor: Pick<Sensor, 'status' | 'transmitting'>,
): SensorStatusInfo {
  return SENSOR_STATUS[sensor.transmitting ? sensor.status : 'disconnected'];
}
