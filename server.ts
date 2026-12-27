import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getClientIpFromHeaders,
  handleAuthForgotPassword,
  handleAuthHealth,
  handleAuthLogin,
  handleAuthRegister,
  sendApiResult,
} from './api/_lib/authService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/auth/health', (_req, res) => {
    sendApiResult(res, handleAuthHealth());
  });

  app.post('/api/auth/register', async (req, res) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || 'unknown');
    const result = await handleAuthRegister(req.body, ip);
    sendApiResult(res, result);
  });

  app.post('/api/auth/login', async (req, res) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || 'unknown');
    const result = await handleAuthLogin(req.body, ip);
    sendApiResult(res, result);
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || 'unknown');
    const result = await handleAuthForgotPassword(req.body, ip);
    sendApiResult(res, result);
  });

  // Frontend mounting: Vite middleware in dev, static dist in prod
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
