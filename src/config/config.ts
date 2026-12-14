import dotenv from 'dotenv';
import path from 'path';
import Joi from 'joi';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const envVarsSchema = Joi.object()
  .keys({
    NODE_ENV: Joi.string().valid('production', 'development', 'test').default('development'),
    PORT: Joi.number().default(8080),
    DATABASE_URL: Joi.string().required().description('PostgreSQL connection URL'),
    JWT_SECRET: Joi.string().required().description('JWT secret key'),
    JWT_ACCESS_EXPIRATION_MINUTES: Joi.number()
      .default(60)
      .description('minutes after which access tokens expire'),
    JWT_REFRESH_EXPIRATION_DAYS: Joi.number()
      .default(30)
      .description('days after which refresh tokens expire'),
    FRONTEND_URL: Joi.string().allow('').optional().description('Frontend URL'),
    BACKEND_URL: Joi.string().allow('').optional().description('Backend public base URL'),
    CORS_ORIGIN: Joi.string().default('*').description('Allowed CORS origins (comma-separated or *)'),
    REDIS_URL: Joi.string().allow('').optional().description('Redis URL'),
    REDIS_HOST: Joi.string().default('127.0.0.1').description('Redis Host'),
    REDIS_PORT: Joi.number().default(6379).description('Redis Port'),
    REDIS_PASSWORD: Joi.string().allow('').optional().description('Redis Password'),
    CACHE_TTL_SECONDS: Joi.number().default(300).description('Default Redis cache TTL in seconds'),
  })
  .unknown();

const { value: envVars, error } = envVarsSchema
  .prefs({ errors: { label: 'key' } })
  .validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const config = {
  env: envVars.NODE_ENV as 'production' | 'development' | 'test',
  port: envVars.PORT as number,
  databaseUrl: envVars.DATABASE_URL as string,
  jwt: {
    secret: envVars.JWT_SECRET as string,
    accessExpirationMinutes: envVars.JWT_ACCESS_EXPIRATION_MINUTES as number,
    refreshExpirationDays: envVars.JWT_REFRESH_EXPIRATION_DAYS as number,
  },
  frontendUrl: envVars.FRONTEND_URL as string | undefined,
  backendUrl: envVars.BACKEND_URL as string | undefined,
  corsOrigin: envVars.CORS_ORIGIN as string,
  redis: {
    url: envVars.REDIS_URL as string | undefined,
    host: envVars.REDIS_HOST as string,
    port: envVars.REDIS_PORT as number,
    password: envVars.REDIS_PASSWORD as string | undefined,
  },
  cache: {
    ttlSeconds: envVars.CACHE_TTL_SECONDS as number,
  },
};

export default config;
