export type InterventionStatus = 'open' | 'closed';

export type InterventionOutcome =
  | 'back_online'
  | 'replaced'
  | 'reconfigured'
  | 'no_fault_found';

export type SensorPosition = 'jaula' | 'ponton';

export interface Intervention {
  id: string;
  site_id: string;
  site_name?: string;
  sensor_id?: string | null;
  sensor_name?: string | null;
  reason: string;
  status: InterventionStatus;
  opened_by: string;
  opened_at: string;
  closed_by?: string | null;
  closed_at?: string | null;
  outcome?: InterventionOutcome | null;
  notes?: string | null;
}

export interface GetInterventionsParams {
  status?: InterventionStatus;
  siteId?: string;
}

export interface Sensor {
  id: string;
  site_id: string;
  name: string;
  position: SensorPosition;
  depth: number;
  oxygen_min: number;
  oxygen_max: number;
  status?: string;
}

export interface Site {
  id: string;
  name: string;
  location?: string;
  sensors?: Sensor[];
}

export const theme = {
  colors: {
    primary: '#2563EB',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    text: '#0F172A',
    muted: '#64748B',
    border: '#CBD5E1',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
  },
  radius: 12,
};