import { Global, Module } from '@nestjs/common';
import { MemoriaService } from './memoria.service.js';

/** "Banco" em memória. Depois é só trocar pelo TypeORM/Prisma + Postgres. */
@Global()
@Module({ providers: [MemoriaService], exports: [MemoriaService] })
export class DatabaseModule {}
