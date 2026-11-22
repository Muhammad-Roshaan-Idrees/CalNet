import { API_PREFIX } from '@calnet/shared';
import cors from 'cors';
import express from 'express';

import { env } from './config/env';
import { errorHandler, notFound } from './middleware/error-handler';
import { router } from './routes';

export const app = express();

app.use(cors({ origin: env.corsOrigins }));
app.use(express.json());

app.use(API_PREFIX, router);

app.use(notFound);
app.use(errorHandler);
