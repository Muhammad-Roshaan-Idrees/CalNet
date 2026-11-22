import { z } from 'zod';

import { USER_ROLES } from '../constants';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.string(),
});

export const userRoleSchema = z.enum(USER_ROLES);
