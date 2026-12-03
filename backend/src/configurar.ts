import type { INestApplication } from '@nestjs/common';
import { carregarEnv } from './database/conexao.js';

/** Configuração comum ao servidor local (main.ts) e à função da Vercel (serverless.ts). */
export function configurar(app: INestApplication) {
  carregarEnv(); // .env local (DATABASE_URL, CORS_ORIGIN, PORT); na Vercel vem do painel
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true });
}
