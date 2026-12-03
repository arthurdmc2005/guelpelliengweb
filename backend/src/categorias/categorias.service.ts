import { ConflictException, Injectable } from '@nestjs/common';
import type { Categoria } from '../common/entidades.js';
import { existe, texto, validar } from '../common/util.js';
import { DbService, traduzirErro } from '../database/db.service.js';

export interface CategoriaDto {
  nome?: string;
  ativo?: boolean;
}

const COLUNAS = 'id, nome, ativo, ordem';

@Injectable()
export class CategoriasService {
  constructor(private readonly db: DbService) {}

  /** Lista na ordem do cardápio, com a contagem de produtos (LEFT JOIN + GROUP BY). */
  listar(apenasAtivas = false) {
    return this.db.query<Categoria & { totalProdutos: number }>(
      `SELECT c.id, c.nome, c.ativo, c.ordem, COUNT(p.id)::int AS "totalProdutos"
         FROM categorias c
         LEFT JOIN produtos p ON p.categoria_id = c.id
        WHERE ($1::boolean = false OR c.ativo)
        GROUP BY c.id
        ORDER BY c.ordem, c.nome`,
      [apenasAtivas],
    );
  }

  async buscar(id: string) {
    const [cat] = await this.db.query<Categoria>(`SELECT ${COLUNAS} FROM categorias WHERE id = $1`, [id]);
    return existe(cat, 'Categoria');
  }

  async criar(dto: CategoriaDto): Promise<Categoria> {
    const nome = texto(dto.nome);
    validar({ nome: nome.length < 3 && 'Use pelo menos 3 letras.' });
    const [cat] = await this.db.query<Categoria>(
      `INSERT INTO categorias (nome, ativo, ordem)
       VALUES ($1, $2, (SELECT COALESCE(MAX(ordem), -1) + 1 FROM categorias))
       RETURNING ${COLUNAS}`,
      [nome, dto.ativo ?? true],
    );
    return cat;
  }

  async atualizar(id: string, dto: CategoriaDto): Promise<Categoria> {
    let nome: string | null = null;
    if (dto.nome !== undefined) {
      nome = texto(dto.nome);
      validar({ nome: nome.length < 3 && 'Use pelo menos 3 letras.' });
    }
    const ativo = dto.ativo === undefined ? null : !!dto.ativo;
    // COALESCE($2, nome): se o campo não veio (null), mantém o valor atual
    const [cat] = await this.db.query<Categoria>(
      `UPDATE categorias
          SET nome = COALESCE($2, nome), ativo = COALESCE($3, ativo)
        WHERE id = $1
       RETURNING ${COLUNAS}`,
      [id, nome, ativo],
    );
    return existe(cat, 'Categoria');
  }

  /**
   * Sobe (-1) ou desce (+1) a categoria na ordem do cardápio: troca a "ordem"
   * dela com a da vizinha. São DOIS UPDATEs que precisam acontecer juntos,
   * então usamos uma transação explícita, escrita passo a passo:
   *   BEGIN → SELECT ... FOR UPDATE → UPDATE → UPDATE → COMMIT  (ou ROLLBACK se der erro)
   */
  async mover(id: string, direcao: number) {
    const conexao = await this.db.conectar(); // a transação inteira usa ESTA conexão
    try {
      await conexao.query('BEGIN');

      // FOR UPDATE trava as linhas até o COMMIT: dois cliques ao mesmo tempo
      // não conseguem embaralhar a ordem.
      const { rows } = await conexao.query<{ id: string; ordem: number }>(
        'SELECT id, ordem FROM categorias ORDER BY ordem, nome FOR UPDATE',
      );
      const i = rows.findIndex((c) => c.id === id);
      existe(rows[i], 'Categoria');
      const j = i + (direcao < 0 ? -1 : 1);

      if (j >= 0 && j < rows.length) {
        await conexao.query('UPDATE categorias SET ordem = $2 WHERE id = $1', [rows[i].id, rows[j].ordem]);
        await conexao.query('UPDATE categorias SET ordem = $2 WHERE id = $1', [rows[j].id, rows[i].ordem]);
      }

      await conexao.query('COMMIT'); // grava os dois UPDATEs de uma vez
    } catch (e) {
      await conexao.query('ROLLBACK').catch(() => undefined); // desfaz o que tiver sido feito
      throw traduzirErro(e);
    } finally {
      conexao.release(); // devolve a conexão ao pool
    }
    return this.listar();
  }

  async remover(id: string) {
    await this.buscar(id);
    const [{ total }] = await this.db.query<{ total: number }>(
      'SELECT COUNT(*)::int AS total FROM produtos WHERE categoria_id = $1',
      [id],
    );
    if (total > 0) throw new ConflictException('Esta categoria ainda tem produtos. Mova ou exclua os produtos antes.');
    await this.db.query('DELETE FROM categorias WHERE id = $1', [id]);
    return { ok: true };
  }
}
