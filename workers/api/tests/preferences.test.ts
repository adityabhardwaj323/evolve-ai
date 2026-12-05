import { describe, expect, it } from 'vitest';
import app from '../src/index.js';
import { generateSessionToken, hashSessionToken } from '../src/auth/sessions.js';

class PreferencesDb {
  readonly tokenHash: string;
  autoMemoryExtract = 1;
  memoryInjectionEnabled = 1;

  constructor(tokenHash: string) { this.tokenHash = tokenHash; }

  prepare(query: string) {
    const sql = query.replace(/\s+/g, ' ');
    return {
      bind: (...args: any[]) => ({
        first: async () => {
          if (sql.includes('FROM sessions s') && args[0] === this.tokenHash) {
            return { session_id: 'session-1', expires_at: new Date(Date.now() + 60000).toISOString(), user_id: 'user-1', email: 'user@example.com', name: 'User' };
          }
          if (sql.includes('FROM user_preferences')) {
            return { auto_memory_extract: this.autoMemoryExtract, memory_injection_enabled: this.memoryInjectionEnabled };
          }
          return null;
        },
        run: async () => {
          if (sql.includes('INSERT INTO user_preferences')) {
            this.autoMemoryExtract = args[2];
            this.memoryInjectionEnabled = args[3];
          }
          return { meta: { changes: 1 } };
        },
      }),
    };
  }
}

describe('Preferences routes', () => {
  it('returns and persists only the authenticated user preferences', async () => {
    const token = generateSessionToken();
    const DB = new PreferencesDb(await hashSessionToken(token));
    const env = { DB, ENVIRONMENT: 'test', CLIENT_ORIGIN: 'http://localhost:5173' } as any;

    const initial = await app.fetch(new Request('http://localhost/preferences', {
      headers: { Authorization: `Bearer ${token}` },
    }), env);
    expect((await initial.json() as any).data).toEqual({ autoMemoryExtract: true, memoryInjectionEnabled: true });

    const update = await app.fetch(new Request('http://localhost/preferences', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify({ memoryInjectionEnabled: false }),
    }), env);
    expect(update.status).toBe(200);
    expect((await update.json() as any).data).toEqual({ memoryInjectionEnabled: false });

    const after = await app.fetch(new Request('http://localhost/preferences', {
      headers: { Authorization: `Bearer ${token}` },
    }), env);
    expect((await after.json() as any).data).toEqual({ autoMemoryExtract: true, memoryInjectionEnabled: false });
  });

  it('rejects non-boolean preference values', async () => {
    const token = generateSessionToken();
    const DB = new PreferencesDb(await hashSessionToken(token));
    const env = { DB, ENVIRONMENT: 'test', CLIENT_ORIGIN: 'http://localhost:5173' } as any;
    const response = await app.fetch(new Request('http://localhost/preferences', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify({ memoryInjectionEnabled: 'false' }),
    }), env);
    expect(response.status).toBe(400);
  });
});
