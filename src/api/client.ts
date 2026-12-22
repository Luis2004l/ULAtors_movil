export class ApiError extends Error {
  /** Inicializa el error con el estado HTTP y el detalle recibido de la API. */
  constructor(public status: number, public detail: unknown) {
    super(`API ${status}`);
  }
}

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://ulamonitors-uat-back.grye.org';

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

/** Actualiza auth token en la aplicación. */
export const setAuthToken = (token: string | null) => {
  authToken = token;
};

/** Actualiza unauthorized handler en la aplicación. */
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

/** Ejecuta la lógica de request. */
export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const body =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && path !== '/token') {
      onUnauthorized?.();
    }
    throw new ApiError(response.status, body?.detail ?? body);
  }

  return body as T;
}

<<<<<<< HEAD
/** Construye las opciones de fetch con encabezados JSON y el cuerpo serializado. */
export const jsonBody = (data: unknown): RequestInit => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

/** Obtiene los datos necesarios para healthcheck. */
export async function getHealthcheck() {
  return request<Record<string, unknown>>('/', { method: 'GET' });
}
=======

>>>>>>> prototipo
