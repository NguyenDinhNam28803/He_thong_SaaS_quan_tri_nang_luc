import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { globalErrorMiddleware } from './middlewares/error.middleware';
import { apiV1Router } from './routes';
import { AppError } from './utils/AppError';

export function createApp(): express.Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  // Health Check
  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'sfia-saas-backend',
      architecture: 'Node.js TypeScript MVC RESTful API',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  });

  // Swagger UI (OpenAPI 3.0 + Bearer JWT)
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // API v1 Routes
  app.use('/api/v1', apiV1Router);

  // 404 Handler
  app.use((req, _res, next) => {
    next(new AppError(`Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
  });

  // Global Error Handler
  app.use(globalErrorMiddleware);

  return app;
}
