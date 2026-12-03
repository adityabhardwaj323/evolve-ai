import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { verifyCsrfAndOrigin } from './middleware/csrf.js';
import { authRouter } from './auth/routes.js';
import { providersRouter } from './routes/providers.js';
import { chatRouter } from './routes/chat.js';
import { conversationsRouter } from './routes/conversations.js';
import { memoryRouter } from './routes/memory.js';
import { projectsRouter } from './routes/projects.js';
import { usageRouter } from './routes/usage.js';
import { graphRouter } from './routes/graph.js';
import { feedbackRouter } from './routes/feedback.js';
import { preferencesRouter } from './routes/preferences.js';
import { adminRouter } from './routes/admin.js';

export interface Env {
  DB: D1Database;
  ENCRYPTION_SECRET: string;
  ENVIRONMENT: string;
  CLIENT_ORIGIN?: string;
  ADMIN_USER_IDS?: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use('*', logger());

// Explicit CORS configuration with strict origins - no wildcards with credentials
app.use('*', async (c, next) => {
  const allowedOrigins = c.env.ENVIRONMENT === 'development' || c.env.ENVIRONMENT === 'test'
    ? ['http://localhost:5173', 'http://127.0.0.1:5173']
    : [];
  if (c.env.CLIENT_ORIGIN && !allowedOrigins.includes(c.env.CLIENT_ORIGIN)) allowedOrigins.push(c.env.CLIENT_ORIGIN);

  const originHeader = c.req.header('Origin');
  const allowedOrigin = originHeader && allowedOrigins.includes(originHeader)
    ? originHeader
    : '';

  const corsMiddleware = cors({
    origin: allowedOrigin,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Cookie'],
    credentials: true,
  });
  return corsMiddleware(c, next);
});

// Modern Security response headers middleware
app.use('*', async (c, next) => {
  await next();
  const connectSources = ["connect-src 'self'", c.env.CLIENT_ORIGIN || ''];
  if (c.env.ENVIRONMENT === 'development' || c.env.ENVIRONMENT === 'test') connectSources.push('http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:8787');
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    connectSources.filter(Boolean).join(' '),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  c.header('Content-Security-Policy', csp);
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
});

// CSRF & Origin protection middleware for state-changing endpoints
app.use('*', verifyCsrfAndOrigin);

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'healthy',
    platform: 'EvolveAI',
    environment: c.env.ENVIRONMENT || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Root information endpoint
app.get('/', (c) => {
  return c.json({
    name: 'EvolveAI API',
    version: '0.3.0',
    description: 'Personal, Model-Agnostic, Self-Evolving AI Intelligence Platform',
    endpoints: {
      health: '/health',
      auth: '/auth/*',
      providers: '/providers/*',
      chat: '/chat/*',
      conversations: '/conversations/*',
      memory: '/memory/*',
      projects: '/projects/*',
      usage: '/usage/*',
    },
  });
});

// Mount modular sub-routers
app.route('/auth', authRouter);
app.route('/providers', providersRouter);
app.route('/chat', chatRouter);
app.route('/conversations', conversationsRouter);
app.route('/memory', memoryRouter);
app.route('/projects', projectsRouter);
app.route('/usage', usageRouter);
app.route('/knowledge-graph', graphRouter);
app.route('/feedback', feedbackRouter);
app.route('/preferences', preferencesRouter);
app.route('/admin', adminRouter);

// Error handling
app.onError((err, c) => {
  console.error('Unhandled API error:', err instanceof Error ? err.name : 'UnknownError');
  return c.json(
    {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred. Please try again.',
      },
    },
    500
  );
});

export default app;
