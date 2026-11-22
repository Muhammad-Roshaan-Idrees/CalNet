import { app } from './app';
import { env } from './config/env';

// Listen on all interfaces so phones on the same Wi-Fi can reach the API.
app.listen(env.port, '0.0.0.0', () => {
  console.log(`API listening on http://localhost:${env.port}`);
});
