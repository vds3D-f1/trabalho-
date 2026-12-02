import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { adminApiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adSpacesRouter } from './routes/adSpaces.js';
import { adminsRouter } from './routes/admins.js';
import { adsRouter } from './routes/ads.js';
import { agentsRouter } from './routes/agents.js';
import { alertsRouter } from './routes/alerts.js';
import { authRouter } from './routes/auth.js';
import { campaignsRouter } from './routes/campaigns.js';
import { financialRouter } from './routes/financial.js';
import { healthRouter } from './routes/health.js';
import { logsRouter } from './routes/logs.js';
import { monetagRouter } from './routes/monetag.js';
import { monitoringRouter } from './routes/monitoring.js';
import { publicAdviewRouter } from './routes/publicAdview.js';
import { reportsRouter } from './routes/reports.js';
import { settingsRouter } from './routes/settings.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set([
    env.ADVIEW_URL.replace(/\/+$/, ''),
    env.ADFLOW_URL.replace(/\/+$/, ''),
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3001',
    'http://localhost:3002'
  ]);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
          callback(null, true);
          return;
        }
        callback(new Error('Origem não autorizada pelo CORS.'));
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/public', publicAdviewRouter);
  app.use('/api/auth', authRouter);

  app.use('/api/campaigns', adminApiRateLimiter, campaignsRouter);
  app.use('/api/ads', adminApiRateLimiter, adsRouter);
  app.use('/api/ad-spaces', adminApiRateLimiter, adSpacesRouter);
  app.use('/api/monetag', adminApiRateLimiter, monetagRouter);
  app.use('/api/agents', adminApiRateLimiter, agentsRouter);
  app.use('/api/monitoring', adminApiRateLimiter, monitoringRouter);
  app.use('/api/reports', adminApiRateLimiter, reportsRouter);
  app.use('/api/financial', adminApiRateLimiter, financialRouter);
  app.use('/api/alerts', adminApiRateLimiter, alertsRouter);
  app.use('/api/settings', adminApiRateLimiter, settingsRouter);
  app.use('/api/admins', adminApiRateLimiter, adminsRouter);
  app.use('/api/logs', adminApiRateLimiter, logsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
