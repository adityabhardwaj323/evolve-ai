import { Hono } from 'hono';
import { Env } from '../index.js';
import { requireAuth, AuthContext } from '../middleware/auth.js';

export const preferencesRouter = new Hono<{ Bindings: Env; Variables: AuthContext }>();
preferencesRouter.use('*', requireAuth);

preferencesRouter.get('/', async (c) => {
  const user = c.get('user');
  const prefs = await c.env.DB.prepare(
    'SELECT auto_memory_extract, memory_injection_enabled FROM user_preferences WHERE user_id = ?'
  ).bind(user.id).first<{ auto_memory_extract: number; memory_injection_enabled: number }>();

  return c.json({
    success: true,
    data: {
      autoMemoryExtract: prefs ? prefs.auto_memory_extract === 1 : true,
      memoryInjectionEnabled: prefs ? prefs.memory_injection_enabled === 1 : true,
    },
  });
});

preferencesRouter.patch('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json({ success: false, error: { code: 'INVALID_INPUT', message: 'A JSON object is required.' } }, 400);
  }

  const hasAutoExtract = Object.prototype.hasOwnProperty.call(body, 'autoMemoryExtract');
  const hasInjection = Object.prototype.hasOwnProperty.call(body, 'memoryInjectionEnabled');
  if (!hasAutoExtract && !hasInjection) {
    return c.json({ success: false, error: { code: 'INVALID_INPUT', message: 'At least one supported preference is required.' } }, 400);
  }
  if ((hasAutoExtract && typeof body.autoMemoryExtract !== 'boolean') ||
      (hasInjection && typeof body.memoryInjectionEnabled !== 'boolean')) {
    return c.json({ success: false, error: { code: 'INVALID_INPUT', message: 'Preference values must be booleans.' } }, 400);
  }

  const current = await c.env.DB.prepare(
    'SELECT auto_memory_extract, memory_injection_enabled FROM user_preferences WHERE user_id = ?'
  ).bind(user.id).first<{ auto_memory_extract: number; memory_injection_enabled: number }>();
  const autoExtract = hasAutoExtract ? Number(body.autoMemoryExtract) : (current?.auto_memory_extract ?? 1);
  const injection = hasInjection ? Number(body.memoryInjectionEnabled) : (current?.memory_injection_enabled ?? 1);
  await c.env.DB.prepare(
    `INSERT INTO user_preferences (id, user_id, auto_memory_extract, memory_injection_enabled, updated_at)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(user_id) DO UPDATE SET
       auto_memory_extract = excluded.auto_memory_extract,
       memory_injection_enabled = excluded.memory_injection_enabled,
       updated_at = CURRENT_TIMESTAMP`
  ).bind(crypto.randomUUID(), user.id, autoExtract, injection).run();

  return c.json({
    success: true,
    data: {
      autoMemoryExtract: hasAutoExtract ? body.autoMemoryExtract : undefined,
      memoryInjectionEnabled: hasInjection ? body.memoryInjectionEnabled : undefined,
    },
  });
});
