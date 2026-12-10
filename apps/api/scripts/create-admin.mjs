import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_KEYLEN = 32;
const SALT_BYTES = 16;

function hashPasswordPbkdf2(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const derived = crypto.pbkdf2Sync(
    Buffer.from(password, 'utf8'),
    salt,
    PBKDF2_ITERATIONS,
    PBKDF2_KEYLEN,
    'sha256'
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function sqlQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || '';
const adminName = (process.env.ADMIN_NAME || 'BilikLab Admin').trim();
const execLocal = process.argv.includes('--local');

if (!adminEmail || !adminEmail.includes('@')) {
  console.error('Error: ADMIN_EMAIL environment variable is required and must be a valid email.');
  process.exit(1);
}

if (adminPassword.length < 8) {
  console.error('Error: ADMIN_PASSWORD environment variable is required (minimum 8 characters).');
  process.exit(1);
}

const id = `user_admin_${crypto.createHash('sha256').update(adminEmail).digest('hex').slice(0, 8)}`;
const uidNum = 10_000 + (crypto.randomBytes(4).readUInt32BE(0) % 90_000);
const studentUid = `BL-${uidNum}`;
const passwordHash = hashPasswordPbkdf2(adminPassword);

const sql = [
  'INSERT INTO users (',
  '  id, student_uid, email, phone, password_hash, auth_provider, full_name,',
  '  grade, exam_group, sub_group, target_score, target_major, daily_goal_minutes,',
  '  onboarding_tutorial_watched, streak_days, longest_streak, total_xp, last_active_date, role',
  ') VALUES (',
  `  ${sqlQuote(id)},`,
  `  ${sqlQuote(studentUid)},`,
  `  ${sqlQuote(adminEmail)},`,
  '  NULL,',
  `  ${sqlQuote(passwordHash)},`,
  "  'email',",
  `  ${sqlQuote(adminName)},`,
  '  11, 1, NULL, 700, NULL, 30, 1, 0, 0, 0, NULL,',
  "  'admin'",
  ')',
  'ON CONFLICT(email) DO UPDATE SET',
  '  password_hash = excluded.password_hash,',
  "  role = 'admin',",
  "  updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now');",
].join('\n');

if (!execLocal) {
  console.log(sql);
  process.exit(0);
}

const tmpFile = path.join(os.tmpdir(), `biliklab-admin-${Date.now()}.sql`);
fs.writeFileSync(tmpFile, sql, 'utf8');
try {
  const res = spawnSync(
    'npx',
    ['wrangler', 'd1', 'execute', 'biliklab-db', '--local', '--file', tmpFile],
    { stdio: 'inherit', shell: process.platform === 'win32' }
  );
  if (res.error) {
    console.error('Failed to execute wrangler:', res.error.message);
    process.exit(1);
  }
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
} finally {
  if (fs.existsSync(tmpFile)) {
    fs.unlinkSync(tmpFile);
  }
}
