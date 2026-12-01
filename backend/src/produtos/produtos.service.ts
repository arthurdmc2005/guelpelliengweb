import { Injectable } from '@nestjs/common';
import type { Produto } from '../common/entidades.js';
import { existe, texto, validar } from '../common/util.js';
import { DbService } from '../database/db.service.js';

export interface ProdutoDto {
  nome?: string;
  desc?: string;
  preco?: number | string;
  cat?: string;
  ativo?: boolean;
  art?: string;
}

export interface FiltroProdutos {
  q?: string;
  cat?: string;
  status?: 'ativos' | 'inativos' | 'todos';
}

/**
 * Preço digitado no formulário → número.
 * Com vírgula, é o formato brasileiro: "1.234,50" → 1234.5 (o ponto é separador de milhar).
 * Sem vírgula, o ponto é a casa decimal: "29.90" → 29.9 (antes virava 2990).
 */
const precoNum = (v: unknown): number => {
  if (typeof v === 'number') return v;
  const s = typeof v === 'string' ? v.trim() : '';
  return parseFloat(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
};

/** Escapa % e _ para a busca por nome não tratá-los como curingas do LIKE. */
const escaparLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

// Os aliases mantêm os nomes de campo que o front-end já usa (desc, cat, art).
const COLUNAS = 'id, nome, descricao AS "desc", preco, categoria_id AS cat, ativo, arte AS art';

@Injectable()
export class ProdutosService {
  constructor(private readonly db: DbService) {}

  /** Filtros opcionais: cada um vira "($n IS NULL OR condição)", então null = sem filtro. */
  listar(f: FiltroProdutos = {}) {
    const q = (f.q ?? '').trim();
    const cat = f.cat && f.cat !== 'todas' ? f.cat : null;
    const ativo = f.status === 'ativos' ? true : f.status === 'inativos' ? false : null;
    return this.db.query<Produto>(
      `SELECT ${COLUNAS}
         FROM produtos
        WHERE ($1::text    IS NULL OR categoria_id = $1)
          AND ($2::boolean IS NULL OR ativo = $2)
          AND ($3::text    IS NULL OR nome ILIKE '%' || $3 || '%')
        ORDER BY criado_em, id`,
      [cat, ativo, q ? escaparLike(q) : null],
    );
  }

  async buscar(id: string) {
    const [p] = await this.db.query<Produto>(`SELECT ${COLUNAS} FROM produtos WHERE id = $1`, [id]);
    return existe(p, 'Produto');
  }

  private async validarDto(dto: ProdutoDto, parcial: boolean) {
    const nome = texto(dto.nome);
    const preco = precoNum(dto.preco);
    const checarCat = !parcial || dto.cat !== undefined;
    const catExiste = checarCat && (await this.db.query('SELECT 1 FROM categorias WHERE id = $1', [dto.cat ?? null])).length > 0;
    validar({
      nome: (!parcial || dto.nome !== undefined) && nome.length < 3 && 'Dê um nome com pelo menos 3 letras.',
      preco: (!parcial || dto.preco !== undefined) && !(preco > 0) && 'Informe um preço válido, ex.: 29,90.',
      cat: checarCat && !catExiste && 'Escolha uma categoria válida.',
    });
    return { nome, preco };
  }

  async criar(dto: ProdutoDto): Promise<Produto> {
    const { nome, preco } = await this.validarDto(dto, false);
    const [p] = await this.db.query<Produto>(
      `INSERT INTO produtos (nome, descricao, preco, categoria_id, arte, ativo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COLUNAS}`,
      [nome, texto(dto.desc), preco, dto.cat, dto.art || 'burger-classico', dto.ativo ?? true],
    );
    return p;
  }

  async atualizar(id: string, dto: ProdutoDto): Promise<Produto> {
    await this.buscar(id);
    const { nome, preco } = await this.validarDto(dto, true);
    // Campo que não veio no PATCH vai como null e o COALESCE mantém o valor atual.
    const [p] = await this.db.query<Produto>(
      `UPDATE produtos
          SET nome         = COALESCE($2, nome),
              preco        = COALESCE($3, preco),
              categoria_id = COALESCE($4, categoria_id),
              descricao    = COALESCE($5, descricao),
              arte         = COALESCE($6, arte),
              ativo        = COALESCE($7, ativo)
        WHERE id = $1
       RETURNING ${COLUNAS}`,
      [
        id,
        dto.nome !== undefined ? nome : null,
        dto.preco !== undefined ? preco : null,
        dto.cat ?? null,
        dto.desc !== undefined ? texto(dto.desc) : null,
        dto.art ?? null,
        dto.ativo === undefined ? null : !!dto.ativo,
      ],
    );
    return existe(p, 'Produto');
  }

  async remover(id: string) {
    const [p] = await this.db.query('DELETE FROM produtos WHERE id = $1 RETURNING id', [id]);
    existe(p, 'Produto');
    return { ok: true };
  }
}
