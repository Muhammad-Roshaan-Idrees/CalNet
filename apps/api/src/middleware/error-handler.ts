import type { ApiError } from '@calnet/shared';
import type { NextFunction, Request, Response } from 'express';

export function notFound(_req: Request, res: Response<ApiError>) {
  res.status(404).json({ message: 'Not found' });
}

export function errorHandler(err: unknown, _req: Request, res: Response<ApiError>, _next: NextFunction) {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
}
