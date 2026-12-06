import 'dotenv/config';
import { Pool } from 'pg';
import { env } from '../config/env.js';
import { hashPassword } from '../security/crypto.js';

const email = process.env.ADMIN_EMAIL ?? 'admin@scalifts.com';
const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 12) {
  console.error('Set ADMIN_PASSWORD (min 12 chars) before running seed.');
  process.exit(1);
}

const pool = new Pool({ connectionString: env.DATABASE_URL });

try {
  const roleRes = await pool.query(`SELECT id FROM roles WHERE name = 'admin' LIMIT 1`);
  const roleId = roleRes.rows[0]?.id;
  if (!roleId) {
    throw new Error('Admin role not found. Run backend/db/schema.sql first.');
  }

  const passwordHash = hashPassword(password);
  await pool.query(
    `INSERT INTO users (email, full_name, password_hash, role_id)
     VALUES ($1, 'Scalifts Admin', $2, $3)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = TRUE`,
    [email, passwordHash, roleId]
  );
  console.log(`Seeded admin user: ${email}`);
} finally {
  await pool.end();
}
