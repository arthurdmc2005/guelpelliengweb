import type { INestApplication } from '@nestjs/common';

/** Configuração comum ao servidor local (main.ts) e à função da Vercel (serverless.ts). */
export function configurar(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true });
}
