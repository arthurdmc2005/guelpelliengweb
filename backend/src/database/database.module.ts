import { Global, Module } from '@nestjs/common';
import { DbService } from './db.service.js';

/** Acesso ao PostgreSQL (Supabase). Global: qualquer service pode injetar o DbService. */
@Global()
@Module({ providers: [DbService], exports: [DbService] })
export class DatabaseModule {}
