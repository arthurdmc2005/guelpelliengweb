import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AppModule } from './app.module.js';
import { configurar } from './configurar.js';

/**
 * Entrada usada na Vercel (api/index.mjs). A app Nest é criada uma vez por instância
 * da função e reaproveitada entre requisições.
 */
type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let instancia: Promise<Handler> | undefined;

async function criar(): Promise<Handler> {
  const app = await NestFactory.create(AppModule, new ExpressAdapter(), { logger: ['error', 'warn'] });
  configurar(app);
  await app.init();
  return app.getHttpAdapter().getInstance();
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  instancia ??= criar();
  (await instancia)(req, res);
}
