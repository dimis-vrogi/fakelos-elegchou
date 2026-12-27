// Settings come from the environment. See .env.example.
const env = process.env;

const url = (env.SITE_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/+$/, '');

export const config = {
  port: Number(env.PORT || 3000),
  url,
  secure: url.startsWith('https://'),
  proxied: !!env.RENDER,
  database: env.DATABASE_URL || '',
  databaseCa: (env.DATABASE_CA || '').replace(/\\n/g, '\n'),
  databaseSsl: env.DATABASE_SSL || '', // off, no-verify, or empty to check the certificate
  schema: env.DB_SCHEMA || 'fakelos',
  fileKey: env.FILE_KEY || '',
  jobKey: env.JOB_KEY || '',
  admin: (env.ADMIN_EMAIL || '').trim().toLowerCase(),
  contact: (env.CONTACT_EMAIL || '').trim(),
  operator: (env.OPERATOR_NAME || '').trim(),
  mailFrom: env.MAIL_FROM || '',
  resend: env.RESEND_API_KEY || '',
  brevo: env.BREVO_API_KEY || '',
  mailFile: env.MAIL_FILE || '', // for tests: write emails to this file instead of sending them
  accountMb: Number(env.ACCOUNT_MB || 100),
  siteMb: Number(env.SITE_MB || 300),
};
config.mail = !!(config.mailFile || (config.mailFrom && (config.resend || config.brevo)));

export function check() {
  const missing = [];
  if (!config.database) missing.push('DATABASE_URL');
  if (config.fileKey.length < 32) missing.push('FILE_KEY (at least 32 random characters)');
  if (!/^[a-z_][a-z0-9_]{0,40}$/.test(config.schema)) missing.push('DB_SCHEMA (lower-case letters, digits and _)');
  if (missing.length) throw new Error('Missing or wrong settings: ' + missing.join(', '));
}
