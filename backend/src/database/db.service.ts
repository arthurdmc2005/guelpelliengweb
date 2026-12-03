import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
} from '@nestjs/common';
import type pg from 'pg';
import { criarPool } from './conexao.js';

/**
 * Quem sabe executar SQL: o DbService (cada consulta pega uma conexão do pool)
 * ou a transação aberta por transacao() (todas as consultas na MESMA conexão).
 */
export interface Executor {
  query<T extends pg.QueryResultRow = any>(sql: string, params?: unknown[]): Promise<T[]>;
}

/**
 * DbService: o ÚNICO ponto do back-end que fala com o PostgreSQL.
 * Substitui o antigo MemoriaService (os arrays em memória).
 *
 * Os services (categorias, produtos, usuários, pedidos...) recebem este serviço por
 * injeção de dependência e escrevem o SQL explicitamente, sem ORM:
 *
 *   const linhas = await this.db.query('SELECT * FROM produtos WHERE id = $1', [id]);
 *
 * SEGURANÇA: os valores vão SEMPRE separados do SQL, como parâmetros ($1, $2...).
 * O driver envia o texto do SQL e os valores em campos diferentes do protocolo
 * do Postgres, então um valor como "'; DROP TABLE usuarios; --" é tratado como
 * texto comum e não como comando (proteção contra SQL injection).
 */
@Injectable()
export class DbService implements Executor, OnModuleDestroy {
  /**
   * O pool é criado só na primeira consulta (lazy). Assim a API sobe mesmo sem
   * DATABASE_URL, e o GET /api/health mostra o problema em vez de a app nem iniciar.
   */
  private _pool?: pg.Pool;
  private get pool() {
    return (this._pool ??= criarPool());
  }

  /**
   * Executa um comando SQL e devolve as linhas do resultado.
   * Cada chamada pega uma conexão livre do pool e a devolve no fim.
   */
  async query<T extends pg.QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
    try {
      const resultado = await this.pool.query<T>(sql, params);
      return resultado.rows;
    } catch (e) {
      throw traduzirErro(e);
    }
  }

  /**
   * Executa várias consultas numa TRANSAÇÃO: ou tudo é gravado, ou nada é.
   *
   *   await this.db.transacao(async (tx) => {
   *     await tx.query('UPDATE ...');
   *     await tx.query('INSERT ...');
   *   });
   *
   * Passo a passo:
   *   1. pega UMA conexão do pool (a transação vale só dentro da mesma conexão);
   *   2. BEGIN: abre a transação;
   *   3. roda a função recebida, que usa `tx` para fazer as consultas;
   *   4. COMMIT: se tudo deu certo, grava de vez;
   *   5. ROLLBACK: se qualquer passo lançou erro, desfaz tudo o que foi feito;
   *   6. release(): devolve a conexão ao pool, aconteça o que acontecer.
   */
  async transacao<T>(fn: (tx: Executor) => Promise<T>): Promise<T> {
    const conexao = await this.conectar();
    try {
      await conexao.query('BEGIN');
      const tx: Executor = {
        query: async (sql, params = []) => (await conexao.query(sql, params)).rows,
      };
      const resultado = await fn(tx);
      await conexao.query('COMMIT');
      return resultado;
    } catch (e) {
      await conexao.query('ROLLBACK').catch(() => undefined);
      throw traduzirErro(e);
    } finally {
      conexao.release();
    }
  }

  /**
   * Empresta uma conexão do pool para quem quer controlar a transação na mão
   * (ver CategoriasService.mover). Quem pega TEM que chamar release() no fim.
   */
  async conectar(): Promise<pg.PoolClient> {
    try {
      return await this.pool.connect();
    } catch (e) {
      throw traduzirErro(e);
    }
  }

  /** Fecha as conexões quando a aplicação Nest é encerrada. */
  async onModuleDestroy() {
    await this._pool?.end();
  }
}

/**
 * Converte os erros do PostgreSQL em respostas HTTP, no mesmo formato que a API
 * já usava (o front-end não precisa mudar):
 *   P0002 (não encontrado, das procedures)         → 404
 *   22023 / P0001 (validação, das procedures)      → 400; o HINT diz o campo do formulário
 *   23514 (CHECK) / 22P02 (tipo inválido) / 23502  → 400
 *   23505 (UNIQUE) / 23503 (chave estrangeira)     → 409
 * Qualquer outro erro (ex.: banco fora do ar) segue como erro 500.
 */
export function traduzirErro(e: unknown): unknown {
  if (e instanceof HttpException) return e;
  const erro = e as Partial<pg.DatabaseError>;
  if (!erro || typeof erro.code !== 'string') return e;
  const msg = erro.message ?? 'Erro no banco de dados.';
  switch (erro.code) {
    case 'P0002':
      return new NotFoundException(msg);
    case '22023':
    case 'P0001':
      return erro.hint
        ? new BadRequestException({ message: 'Dados inválidos', erros: { [erro.hint]: msg } })
        : new BadRequestException(msg);
    case '23514':
    case '22P02':
    case '23502':
      return new BadRequestException(`Dados inválidos${erro.constraint ? ` (regra ${erro.constraint})` : ''}.`);
    case '23505':
      return new ConflictException('Já existe um registro com esses dados.');
    case '23503':
      return new ConflictException('Este registro está ligado a outros dados e não pode ser alterado assim.');
    default:
      return e;
  }
}
