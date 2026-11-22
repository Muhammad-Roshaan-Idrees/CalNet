import type { z } from 'zod';

import type { healthResponseSchema, userRoleSchema } from '../schemas';

export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;

export interface ApiError {
  message: string;
  code?: string;
}
