import { describe, expect, it } from 'vitest';
import app from '../src/index.js';
import { generateSessionToken, hashSessionToken } from '../src/auth/sessions.js';

class AdminDb {
  tokenHash: string;
  userId: string;
  platformKey: Record<string, any> | null = null;
  constructor(tokenHash: string, userId: string) { this.tokenHash = tokenHash; this.userId = userId; }

  prepare(query: string) {
    const sql = query.replace(/\s+/g, ' ').toLowerCase();
    const statement = (args: any[] = []) => ({
        first: async () => {
          if (sql.includes('from sessions s') && args[0] === this.tokenHash) {
            return { session_id: 'session-1', expires_at: new Date(Date.now() + 60000).toISOString(), user_id: this.userId, email: 'owner@example.com', name: 'Test User' };
          }
          if (sql.includes('count(*) as count from users where last_seen_at')) return { count: 1 };
          if (sql.includes('count(*) as count from users')) return { count: 2 };
          return null;
        },
        all: async () => ({ results: sql.includes('from platform_provider_credentials') ? (this.platformKey ? [{ id: this.platformKey.id, provider_type: this.platformKey.provider_type, label: this.platformKey.label, masked_key: this.platformKey.masked_key, default_model: this.platformKey.default_model, is_active: this.platformKey.is_active }] : []) : [{ id: 'user-2', email: 'member@example.com', name: 'Member', created_at: '2026-12-01 12:00:00', last_seen_at: '2026-12-03 12:00:00', request_count: 3, total_tokens: 1500 }] }),
        run: async () => {
          if (sql.includes('insert into platform_provider_credentials')) {
            const [id, provider_type, label, encrypted_key, key_iv, masked_key, default_model, encryption_version] = args;
            this.platformKey = { id, provider_type, label, encrypted_key, key_iv, masked_key, default_model, is_active: 1, encryption_version };
          }
          if (sql.includes('delete from platform_provider_credentials')) this.platformKey = null;
          return { meta: { changes: 1 } };
        },
    });
    return { ...statement(), bind: (...args: any[]) => statement(args) };
  }
}

async function request(userId: string, path: string, admins = 'owner-user-id', init: RequestInit = {}) {
  const token = generateSessionToken();
  const DB = new AdminDb(await hashSessionToken(token), userId);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return app.fetch(new Request(`http://localhost/admin${path}`, { ...init, headers }), { DB, ENVIRONMENT: 'test', ADMIN_USER_IDS: admins, ENCRYPTION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef' } as any);
}

describe('Owner admin routes', () => {
  it('only grants admin access to an allowlisted authenticated email', async () => {
    const response = await request('owner-user-id', '/access', ' OWNER-USER-ID, other-user-id ');
    expect(response.status).toBe(200);
    expect((await response.json() as any).data.isAdmin).toBe(true);
    const denied = await request('member-user-id', '/overview');
    expect(denied.status).toBe(403);
  });

  it('returns user emails and recent activity only to an allowlisted admin', async () => {
    const response = await request('owner-user-id', '/overview');
    expect(response.status).toBe(200);
    const body = await response.json() as any;
    expect(body.data.totalUsers).toBe(2);
    expect(body.data.activeUsersLast15Minutes).toBe(1);
    expect(body.data.users[0].email).toBe('member@example.com');
    expect(body.data.users[0].total_tokens).toBe(1500);
  });

  it('encrypts platform provider keys and never returns plaintext', async () => {
    const token = generateSessionToken();
    const DB = new AdminDb(await hashSessionToken(token), 'owner-user-id');
    const env = { DB, ENVIRONMENT: 'test', ADMIN_USER_IDS: 'owner-user-id', ENCRYPTION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef' } as any;
    const apiKey = 'owner-test-provider-key-12345';
    const saved = await app.fetch(new Request('http://localhost/admin/providers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerType: 'gemini', apiKey, defaultModel: 'gemini-1.5-flash' }),
    }), env);
    expect(saved.status).toBe(201);
    expect((await saved.clone().text()).includes(apiKey)).toBe(false);
    expect(DB.platformKey?.encrypted_key).not.toBe(apiKey);

    const listed = await app.fetch(new Request('http://localhost/admin/providers', {
      headers: { Authorization: `Bearer ${token}` },
    }), env);
    expect(listed.status).toBe(200);
    const listedText = await listed.text();
    expect(listedText).toContain('masked_key');
    expect(listedText).not.toContain(apiKey);
    expect(listedText).not.toContain(DB.platformKey?.encrypted_key);
  });
});
