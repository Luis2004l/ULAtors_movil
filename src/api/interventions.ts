import { request } from '@/api/client';

export type InterventionStatus = 'open' | 'closed';
export type InterventionOutcome =
  | 'back_online'
  | 'replaced'
  | 'reconfigured'
  | 'no_fault_found';

export interface Intervention {
  id: number;
  site_id: number;
  sensor_id: number | null;
  reason: string;
  status: InterventionStatus;
  outcome: InterventionOutcome | null;
  outcome_notes: string | null;
  opened_by: number;
  closed_by: number | null;
  opened_at: string;
  closed_at: string | null;
}

export interface InterventionFilters {
  site_id?: number;
  sensor_id?: number;
  status?: InterventionStatus;
  page?: number;
  page_size?: number;
}

export interface PaginatedInterventions {
  data: Intervention[];
  meta: {
    totalCount: number;
    page: number;
    pageSize: number;
  };
}

/** Obtiene los datos necesarios para interventions. */
export async function getInterventions(
  filters: InterventionFilters = {},
) {
  const params = new URLSearchParams();

  if (filters.site_id !== undefined) {
    params.set('site_id', String(filters.site_id));
  }
  if (filters.sensor_id !== undefined) {
    params.set('sensor_id', String(filters.sensor_id));
  }
  if (filters.status !== undefined) {
    params.set('status', filters.status);
  }
  if (filters.page !== undefined) {
    params.set('page', String(filters.page));
  }
  if (filters.page_size !== undefined) {
    params.set('page_size', String(filters.page_size));
  }

  const query = params.toString();
  const path = query ? `/interventions?${query}` : '/interventions';

  return request<PaginatedInterventions>(path, {
    method: 'GET',
  });
}

export interface CloseInterventionInput {
  outcome: InterventionOutcome;
  outcome_notes?: string;
}

/** Cierra intervention y devuelve el resultado actualizado. */
export async function closeIntervention(
  interventionId: number,
  input: CloseInterventionInput,
) {
  return request<Intervention>(
    `/interventions/${interventionId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
}

