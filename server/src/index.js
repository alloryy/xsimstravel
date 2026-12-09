import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`[Server] Travelxism API berjalan pada port ${env.port} (${env.nodeEnv})`);
});
