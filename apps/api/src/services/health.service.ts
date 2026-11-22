import type { HealthResponse } from '@calnet/shared';

export function getHealth(): HealthResponse {
  return { status: 'ok', timestamp: new Date().toISOString() };
}
