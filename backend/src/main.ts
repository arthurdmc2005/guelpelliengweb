import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurar } from './configurar.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configurar(app);
  const porta = process.env.PORT ?? 3333;
  await app.listen(porta);
  console.log(`DarkGrill API rodando em http://localhost:${porta}/api`);
}
await bootstrap();
