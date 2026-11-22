export const env = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:8081')
    .split(',')
    .map((origin) => origin.trim()),
  nodeEnv: process.env.NODE_ENV ?? 'development',
};
