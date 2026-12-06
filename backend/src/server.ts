import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { PgStore } from './db/store.js';

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

// Ensure database tables and default roles exist on fresh deployments (e.g. Render Postgres)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '..', 'db', 'schema.sql');
const schemaSql = await fs.readFile(schemaPath, 'utf8');
await pool.query(schemaSql);

const store = new PgStore(pool);
const app = createApp(store);

const server = app.listen(env.PORT, () => {
  console.log(`Scalifts API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

process.on('SIGTERM', async () => {
  server.close();
  await pool.end();
});
