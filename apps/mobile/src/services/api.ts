import { API_PREFIX, type HealthResponse } from '@calnet/shared';

import { API_URL } from '@/constants/config';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${API_PREFIX}${path}`, init);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthResponse>('/health'),
};
