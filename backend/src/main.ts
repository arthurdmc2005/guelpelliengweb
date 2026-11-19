import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true });
  const porta = process.env.PORT ?? 3333;
  await app.listen(porta);
  console.log(`DarkGrill API rodando em http://localhost:${porta}/api`);
}
await bootstrap();
