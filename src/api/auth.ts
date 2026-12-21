import { request } from '@/api/client';

export interface ApiUser {
  username: string;
  email: string | null;
  full_name: string | null;
  disabled: boolean;
  scopes: string[];
}

/** Ejecuta la operación de login. */
export async function login(username: string, password: string) {
  return request<{ access_token: string; token_type: string }>('/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username, password }).toString(),
  });
}


