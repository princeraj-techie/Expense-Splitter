import express, { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import xss from 'xss-clean';
import compression from 'compression';
import cors from 'cors';
import passport from 'passport';
import httpStatus from 'http-status';
import swaggerUi from 'swagger-ui-express';
import config from './config/config';
import * as morgan from './config/morgan';
import { jwtStrategy } from './config/passport';
import { openApiSpec } from './config/swagger';
import { authLimiter } from './common/middlewares/rateLimiter.middleware';
import { errorConverter, errorHandler } from './common/middlewares/error.middleware';
import { ApiError } from './common/utils/ApiError';
import { healthRoutes } from './modules/health';
import v1Routes from './routes/v1';

const app: Express = express();
app.set('trust proxy', 1);

if (config.env !== 'test') {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(helmet());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(xss());
app.use(compression());

const corsOrigin =
  config.corsOrigin === '*'
    ? '*'
    : config.corsOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

app.use(
  cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['X-Cache'],
  }),
);
app.options('*', cors({ origin: corsOrigin }));

app.use(passport.initialize());
passport.use('jwt', jwtStrategy);

if (config.env === 'production') {
  app.use('/v1/auth', authLimiter);
}

app.use('/health', healthRoutes);
app.get('/docs.json', (_req, res) => {
  res.json(openApiSpec);
});
app.use(
  '/docs',
  (_req: Request, res: Response, next: NextFunction) => {
    res.removeHeader('Content-Security-Policy');
    next();
  },
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'SplitFlow API Docs',
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);
app.use('/v1', v1Routes);

app.use((_req, _res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, 'general.NOT_FOUND'));
});

app.use(errorConverter);
app.use(errorHandler);

export default app;
