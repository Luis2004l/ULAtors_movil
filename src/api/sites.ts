import { request } from '@/api/client';

export interface Site {
  id: number;
  code: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  active: boolean;
  sensors?: SiteSensor[];
  [key: string]: unknown;
}

export interface SiteSensor {
  id: number;
  sensor_name: string;
  position: 'jaula' | 'ponton';
  depth: number;
  transmitting: boolean;
  status: 'ok' | 'out_of_range' | 'no_data';
  [key: string]: unknown;
}

export interface SiteFilters {
  q?: string;
  area?: string;
  active?: boolean;
  page?: number;
  page_size?: number;
}

export interface PaginatedSites {
  data: Site[];
  meta: {
    totalCount: number;
    page: number;
    pageSize: number;
  };
}

/** Obtiene los datos necesarios para sites. */
export async function getSites(filters: SiteFilters = {}) {
  const params = new URLSearchParams();

  if (filters.q) params.set('q', filters.q);
  if (filters.area) params.set('area', filters.area);
  if (filters.active !== undefined) {
    params.set('active', String(filters.active));
  }
  if (filters.page !== undefined) params.set('page', String(filters.page));
  if (filters.page_size !== undefined) {
    params.set('page_size', String(filters.page_size));
  }

  const query = params.toString();
  return request<PaginatedSites>(query ? `/sites?${query}` : '/sites', {
    method: 'GET',
  });
}

/** Obtiene los datos necesarios para site. */
export async function getSite(siteId: number) {
  return request<Site>(`/sites/${siteId}`, { method: 'GET' });
}