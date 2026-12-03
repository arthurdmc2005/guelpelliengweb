import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DbService } from '../database/db.service.js';

/** GET /api/health: confirma que a API está no ar e consegue falar com o banco. */
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly db: DbService) {}

  @Get()
  async verificar() {
    try {
      const [{ agora }] = await this.db.query<{ agora: Date }>('SELECT now() AS agora');
      return { ok: true, banco: 'conectado', agora };
    } catch (e) {
      this.logger.error(`Banco indisponível: ${e instanceof Error ? e.message : String(e)}`);
      throw new ServiceUnavailableException({ ok: false, banco: 'indisponível' });
    }
  }
}
