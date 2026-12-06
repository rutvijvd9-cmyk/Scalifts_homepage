import { Pool } from 'pg';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { PgStore } from './db/store.js';

const pool = new Pool({ connectionString: env.DATABASE_URL });
const store = new PgStore(pool);
const app = createApp(store);

const server = app.listen(env.PORT, () => {
  console.log(`Scalifts API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

process.on('SIGTERM', async () => {
  server.close();
  await pool.end();
});
