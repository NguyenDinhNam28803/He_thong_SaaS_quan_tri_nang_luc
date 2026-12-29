import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  DB_HOST: z.string().min(1).default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(1433),
  DB_NAME: z.string().min(1).default('sfia_saas_db'),
  DB_USER: z.string().min(1).default('sa'),
  DB_PASSWORD: z.string().default(''),
  DB_ENCRYPT: z
    .string()
    .transform((val) => val === 'true')
    .default('false'),
  DB_TRUST_SERVER_CERT: z
    .string()
    .transform((val) => val === 'true')
    .default('true'),

  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET phải có ít nhất 16 ký tự')
    .default('dev-sfia-saas-jwt-secret-key-change-me'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  AI_PROVIDER: z.enum(['gemini', 'openai']).default('gemini'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL: z.string().default('gemini-2.5-flash'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Cấu hình biến môi trường (.env) không hợp lệ:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
