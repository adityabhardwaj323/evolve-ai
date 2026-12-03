import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { Env } from '../index.js';
import { AuthContext, requireAuth } from '../middleware/auth.js';
import { encryptCredential } from '../security/crypto.js';
import { ProviderRegistry } from '@evolve-ai/provider-sdk';
import { ProviderType } from '@evolve-ai/shared-types';

export const adminRouter = new Hono<{ Bindings: Env; Variables: AuthContext }>();
adminRouter.use('*', requireAuth);
const providerRegistry = ProviderRegistry.getInstance();

function isPlatformAdmin(userId: string, configuredAdmins?: string): boolean {
  if (!configuredAdmins) return false;
  const allowlist = configuredAdmins.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
  return allowlist.includes(userId.trim().toLowerCase());
}

const requirePlatformAdmin = createMiddleware<{ Bindings: Env; Variables: AuthContext }>(async (c, next) => {
  if (!isPlatformAdmin(c.get('user').id, c.env.ADMIN_USER_IDS)) {
    return c.json({ success: false, error: { code: 'ADMIN_REQUIRED', message: 'Platform administrator access is required.' } }, 403);
  }
  await next();
});

adminRouter.get('/access', async (c) => {
  return c.json({ success: true, data: { isAdmin: isPlatformAdmin(c.get('user').id, c.env.ADMIN_USER_IDS) } });
});

adminRouter.get('/overview', requirePlatformAdmin, async (c) => {
  c.header('Cache-Control', 'private, no-store');
  const total = await c.env.DB.prepare('SELECT COUNT(*) AS count FROM users').first<{ count: number }>();
  const active = await c.env.DB.prepare(
    "SELECT COUNT(*) AS count FROM users WHERE last_seen_at >= datetime('now', '-15 minutes')"
  ).first<{ count: number }>();
  const limitValue = Number(c.req.query('limit') || 100);
  const limit = Number.isFinite(limitValue) ? Math.min(100, Math.max(1, Math.floor(limitValue))) : 100;
  const rows = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.created_at, u.last_seen_at,
            COUNT(ue.id) AS request_count, COALESCE(SUM(ue.total_tokens), 0) AS total_tokens
     FROM users u
     LEFT JOIN usage_events ue ON ue.user_id = u.id
     GROUP BY u.id, u.email, u.name, u.created_at, u.last_seen_at
     ORDER BY u.last_seen_at DESC, u.created_at DESC
     LIMIT ?`
  ).bind(limit).all();

  return c.json({
    success: true,
    data: {
      totalUsers: total?.count || 0,
      activeUsersLast15Minutes: active?.count || 0,
      activeWindowMinutes: 15,
      users: rows.results || [],
      hasMore: (total?.count || 0) > (rows.results?.length || 0),
    },
  });
});

adminRouter.get('/providers', requirePlatformAdmin, async (c) => {
  c.header('Cache-Control', 'private, no-store');
  const rows = await c.env.DB.prepare(
    `SELECT id, provider_type, label, masked_key, default_model, is_active, created_at, updated_at
     FROM platform_provider_credentials ORDER BY provider_type`
  ).all();
  return c.json({ success: true, data: rows.results || [] });
});

adminRouter.post('/providers', requirePlatformAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json({ success: false, error: { code: 'INVALID_INPUT', message: 'A JSON object is required.' } }, 400);
  }
  const providerType = body.providerType;
  const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  const defaultModel = typeof body.defaultModel === 'string' ? body.defaultModel.trim() : '';
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  if (typeof providerType !== 'string' || !apiKey || apiKey.length > 512 || !defaultModel || defaultModel.length > 128 || label.length > 80) {
    return c.json({ success: false, error: { code: 'INVALID_INPUT', message: 'Provider, key, label, or model is missing or exceeds its allowed size.' } }, 400);
  }
  try {
    providerRegistry.get(providerType as ProviderType);
  } catch {
    return c.json({ success: false, error: { code: 'INVALID_PROVIDER', message: 'Choose a supported provider.' } }, 400);
  }

  const id = crypto.randomUUID();
  const encrypted = await encryptCredential(apiKey, c.env.ENCRYPTION_SECRET, { userId: 'platform', credentialId: id });
  const providerLabel = label || `${providerType} Platform Key`;
  await c.env.DB.prepare(
    `INSERT INTO platform_provider_credentials
       (id, provider_type, label, encrypted_key, key_iv, masked_key, default_model, is_active, encryption_version, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT(provider_type) DO UPDATE SET
       id = excluded.id, label = excluded.label, encrypted_key = excluded.encrypted_key,
       key_iv = excluded.key_iv, masked_key = excluded.masked_key, default_model = excluded.default_model,
       is_active = 1, encryption_version = excluded.encryption_version, updated_at = CURRENT_TIMESTAMP`
  ).bind(id, providerType, providerLabel, encrypted.encryptedKey, encrypted.keyIv, encrypted.maskedKey, defaultModel, encrypted.encryptionVersion).run();

  return c.json({ success: true, data: { id, providerType, label: providerLabel, maskedKey: encrypted.maskedKey, defaultModel, isActive: true } }, 201);
});

adminRouter.delete('/providers/:providerType', requirePlatformAdmin, async (c) => {
  const providerType = c.req.param('providerType');
  const result = await c.env.DB.prepare(
    'DELETE FROM platform_provider_credentials WHERE provider_type = ?'
  ).bind(providerType).run();
  if ((result.meta.changes ?? 0) === 0) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Platform provider key not found.' } }, 404);
  }
  return c.json({ success: true, data: { deleted: true } });
});
