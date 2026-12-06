import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { PgStore } from './db/store.js';
import { hashPassword } from './security/crypto.js';

function normalizeDbUrl(raw: string, isProd: boolean): string {
  if (!isProd) return raw;
  const u = new URL(raw);
  u.searchParams.delete('sslmode');
  return u.toString();
}

const pool = new Pool({
  connectionString: normalizeDbUrl(env.DATABASE_URL, env.NODE_ENV === 'production'),
  ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

// Ensure database tables and default roles exist on fresh deployments (e.g. Render Postgres)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '..', 'db', 'schema.sql');
const schemaSql = await fs.readFile(schemaPath, 'utf8');
await pool.query(schemaSql);

const adminId = env.ADMIN_USERNAME || env.ADMIN_EMAIL;
if (adminId && env.ADMIN_PASSWORD) {
  const roleRes = await pool.query(`SELECT id FROM roles WHERE name = 'admin' LIMIT 1`);
  const roleId = roleRes.rows[0]?.id;
  if (roleId) {
    await pool.query(
      `INSERT INTO users (email, full_name, password_hash, role_id)
       VALUES ($1, 'Scalifts Admin', $2, $3)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = TRUE`,
      [adminId, hashPassword(env.ADMIN_PASSWORD), roleId]
    );
  }
}

const store = new PgStore(pool);
const app = createApp(store);

const server = app.listen(env.PORT, () => {
  console.log(`Scalifts API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

process.on('SIGTERM', async () => {
  server.close();
  await pool.end();
});
