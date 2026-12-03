import { Injectable } from '@nestjs/common';
import { BAIRROS } from '../common/entidades.js';
import type { Endereco } from '../common/entidades.js';
import { existe, texto, validar } from '../common/util.js';
import { DbService, type Executor } from '../database/db.service.js';

export interface EnderecoDto {
  apelido?: string;
  rua?: string;
  bairro?: string;
  comp?: string;
  principal?: boolean;
}

const COLUNAS = 'id, usuario_id AS "usuarioId", apelido, rua, bairro, comp, principal';

/**
 * Cada cliente tem no máximo UM endereço principal (índice único parcial no banco).
 * Por isso trocar o principal é sempre: desmarcar o antigo → marcar o novo,
 * dentro de uma transação.
 */
@Injectable()
export class EnderecosService {
  constructor(private readonly db: DbService) {}

  /** Garante que o usuário existe e trava a linha dele até o fim da transação
   *  (duas mudanças de endereço do mesmo cliente não se atropelam). */
  private async travarUsuario(tx: Executor, usuarioId: string) {
    const [u] = await tx.query('SELECT id FROM usuarios WHERE id = $1 FOR UPDATE', [usuarioId]);
    existe(u, 'Usuário');
  }

  async listar(usuarioId: string) {
    const [u] = await this.db.query('SELECT id FROM usuarios WHERE id = $1', [usuarioId]);
    existe(u, 'Usuário');
    return this.db.query<Endereco>(`SELECT ${COLUNAS} FROM enderecos WHERE usuario_id = $1 ORDER BY criado_em, id`, [usuarioId]);
  }

  async buscar(usuarioId: string, id: string) {
    const [e] = await this.db.query<Endereco>(`SELECT ${COLUNAS} FROM enderecos WHERE id = $1 AND usuario_id = $2`, [id, usuarioId]);
    return existe(e, 'Endereço');
  }

  criar(usuarioId: string, dto: EnderecoDto): Promise<Endereco> {
    const rua = texto(dto.rua), bairro = texto(dto.bairro);
    validar({
      rua: rua.length < 5 && 'Informe a rua e o número.',
      bairro: !BAIRROS.includes(bairro) && 'Escolha o bairro.',
    });
    return this.db.transacao(async (tx) => {
      await this.travarUsuario(tx, usuarioId);
      const outros = await tx.query('SELECT 1 FROM enderecos WHERE usuario_id = $1 LIMIT 1', [usuarioId]);
      const principal = outros.length === 0 || !!dto.principal; // o primeiro endereço é sempre o principal
      if (principal) await tx.query('UPDATE enderecos SET principal = false WHERE usuario_id = $1 AND principal', [usuarioId]);
      const [e] = await tx.query<Endereco>(
        `INSERT INTO enderecos (usuario_id, apelido, rua, bairro, comp, principal)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${COLUNAS}`,
        [usuarioId, texto(dto.apelido) || 'Endereço', rua, bairro, texto(dto.comp), principal],
      );
      return e;
    });
  }

  async atualizar(usuarioId: string, id: string, dto: EnderecoDto): Promise<Endereco> {
    await this.buscar(usuarioId, id);
    if (dto.rua !== undefined) validar({ rua: texto(dto.rua).length < 5 && 'Informe a rua e o número.' });
    if (dto.bairro !== undefined) validar({ bairro: !BAIRROS.includes(texto(dto.bairro)) && 'Escolha o bairro.' });
    return this.db.transacao(async (tx) => {
      await this.travarUsuario(tx, usuarioId);
      if (dto.principal) {
        await tx.query('UPDATE enderecos SET principal = false WHERE usuario_id = $1 AND principal AND id <> $2', [usuarioId, id]);
      }
      const [e] = await tx.query<Endereco>(
        `UPDATE enderecos
            SET rua       = COALESCE($3, rua),
                bairro    = COALESCE($4, bairro),
                apelido   = COALESCE($5, apelido),
                comp      = COALESCE($6, comp),
                principal = principal OR $7
          WHERE id = $1 AND usuario_id = $2
         RETURNING ${COLUNAS}`,
        [
          id,
          usuarioId,
          dto.rua !== undefined ? texto(dto.rua) : null,
          dto.bairro !== undefined ? texto(dto.bairro) : null,
          dto.apelido !== undefined ? texto(dto.apelido) || 'Endereço' : null,
          dto.comp !== undefined ? texto(dto.comp) : null,
          !!dto.principal,
        ],
      );
      return existe(e, 'Endereço');
    });
  }

  /** Se o endereço removido era o principal, o mais antigo que sobrou vira principal. */
  remover(usuarioId: string, id: string) {
    return this.db.transacao(async (tx) => {
      await this.travarUsuario(tx, usuarioId);
      const [e] = await tx.query<{ principal: boolean }>(
        'DELETE FROM enderecos WHERE id = $1 AND usuario_id = $2 RETURNING principal',
        [id, usuarioId],
      );
      existe(e, 'Endereço');
      if (e.principal) {
        await tx.query(
          `UPDATE enderecos SET principal = true
            WHERE id = (SELECT id FROM enderecos WHERE usuario_id = $1 ORDER BY criado_em, id LIMIT 1)`,
          [usuarioId],
        );
      }
      return { ok: true };
    });
  }
}
