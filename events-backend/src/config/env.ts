import dotenv from 'dotenv';
import path from 'path';
import Joi from 'joi';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Define validation schema
const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  API_PREFIX: Joi.string().default('/api'),
  
  // Database
  DATABASE_URL: Joi.string().required().description('PostgreSQL connection string'),
  
  // JWT
  JWT_SECRET: Joi.string().required().description('JWT secret key'),
  JWT_EXPIRES_IN: Joi.string().default('24h'),
  
  // Stripe
  STRIPE_SECRET_KEY: Joi.string().required().description('Stripe secret key'),
  STRIPE_PUBLISHABLE_KEY: Joi.string().optional().description('Stripe publishable key (optional for local dev)'),
  STRIPE_WEBHOOK_SECRET: Joi.string().optional().description('Stripe webhook secret (optional for local dev)'),
  
  // Frontend
  FRONTEND_URL: Joi.string().default('http://localhost:4200'),
  
  // File Upload
  UPLOAD_DIR: Joi.string().default('uploads'),
  MAX_FILE_SIZE: Joi.number().default(5242880), // 5MB
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: Joi.number().default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: Joi.number().default(100),
  
  // Logging
  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly')
    .default('info'),
  
  // Redis
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().optional(),
  REDIS_ENABLED: Joi.boolean().default(true),
  
  // Cache
  CACHE_TTL_DEFAULT: Joi.number().default(300), // 5 minutes
  CACHE_TTL_EVENTS: Joi.number().default(600), // 10 minutes
  CACHE_TTL_USERS: Joi.number().default(900), // 15 minutes
}).unknown();

// Validate environment variables
const { error, value: envVars } = envSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

// Export configuration
export const config = {
  env: envVars.NODE_ENV as string,
  port: envVars.PORT as number,
  apiPrefix: envVars.API_PREFIX as string,
  
  database: {
    url: envVars.DATABASE_URL as string,
  },
  
  jwt: {
    secret: envVars.JWT_SECRET as string,
    expiresIn: envVars.JWT_EXPIRES_IN as string,
  },
  
  stripe: {
    secretKey: envVars.STRIPE_SECRET_KEY as string | undefined,
    publishableKey: envVars.STRIPE_PUBLISHABLE_KEY as string | undefined,
    webhookSecret: envVars.STRIPE_WEBHOOK_SECRET as string | undefined,
  },
  
  frontend: {
    url: envVars.FRONTEND_URL as string,
  },
  
  upload: {
    dir: envVars.UPLOAD_DIR as string,
    maxFileSize: envVars.MAX_FILE_SIZE as number,
  },
  
  rateLimit: {
    windowMs: envVars.RATE_LIMIT_WINDOW_MS as number,
    maxRequests: envVars.RATE_LIMIT_MAX_REQUESTS as number,
  },
  
  logging: {
    level: envVars.LOG_LEVEL as string,
  },
  
  redis: {
    host: envVars.REDIS_HOST as string,
    port: envVars.REDIS_PORT as number,
    password: envVars.REDIS_PASSWORD as string | undefined,
    enabled: envVars.REDIS_ENABLED as boolean,
  },
  
  cache: {
    ttl: {
      default: envVars.CACHE_TTL_DEFAULT as number,
      events: envVars.CACHE_TTL_EVENTS as number,
      users: envVars.CACHE_TTL_USERS as number,
    },
  },
};

export default config;





