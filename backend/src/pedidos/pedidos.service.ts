import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FLUXO, PAGAMENTOS, STATUS } from '../common/entidades.js';
import type { Pagamento, Pedido, StatusPedido } from '../common/entidades.js';
import { existe, texto, validar } from '../common/util.js';
import { DbService } from '../database/db.service.js';

export interface CriarPedidoDto {
  usuarioId?: string;
  enderecoId?: string;
  pay?: Pagamento;
  troco?: string;
  itens?: { pid: string; qty: number; obs?: string }[];
}

export interface AtualizarPedidoDto {
  status?: StatusPedido;
  itens?: { pid: string; qty: number; obs?: string }[];
  pay?: Pagamento;
  troco?: string;
}

export interface FiltroPedidos {
  status?: string; // um ou vários separados por vírgula
  email?: string;
  usuarioId?: string;
}

type PedidoComTotal = Pedido & { total: number };

/**
 * Consulta base de pedidos (Kanban, cozinha, histórico, "meus pedidos").
 * JOIN explícito das 4 tabelas e GROUP BY por pedido:
 *   pedidos ─┬─ LEFT JOIN usuarios      → nome e e-mail do cliente
 *            └─ LEFT JOIN itens_pedido  → um registro por item...
 *                 └─ LEFT JOIN produtos → ...com a ilustração atual do produto (art)
 * O GROUP BY junta as linhas dos itens de volta em um pedido só: jsonb_agg monta o
 * array "itens" e uma subconsulta em historico_status monta o objeto "hist"
 * { status: milissegundos }. O resultado tem o mesmo formato que o front-end já usava.
 * `filtro` é o WHERE (sempre com parâmetros $1, $2...), nunca texto vindo do usuário.
 */
const consultaPedidos = (filtro: string, ordem = 'ORDER BY p.criado_em DESC, p.numero DESC') => `
  SELECT p.id,
         p.numero                                     AS num,
         p.usuario_id                                 AS "usuarioId",
         COALESCE(u.nome, 'Cliente removido')         AS cliente,
         COALESCE(u.email, '')                        AS email,
         p.bairro,
         p.rua,
         p.pagamento                                  AS pay,
         COALESCE(trim_scale(p.troco_para)::text, '') AS troco,
         p.status,
         p.criado_em,
         p.total,
         COALESCE(
           jsonb_agg(jsonb_build_object(
             'pid',   COALESCE(ip.produto_id, ''),
             'nome',  ip.nome_produto,        -- nome copiado no momento do pedido
             'preco', ip.preco_unitario,      -- preço copiado no momento do pedido
             'qty',   ip.quantidade,
             'obs',   ip.observacao,
             'art',   COALESCE(pr.arte, 'burger-classico')
           ) ORDER BY ip.id) FILTER (WHERE ip.id IS NOT NULL),
           '[]'::jsonb)                               AS itens,
         COALESCE((
           -- se um status se repetir, fica o horário mais recente (o último do ORDER BY)
           SELECT jsonb_object_agg(hs.status, round(extract(epoch FROM hs.registrado_em) * 1000)::bigint
                                   ORDER BY hs.registrado_em, hs.id)
             FROM historico_status hs
            WHERE hs.pedido_id = p.id
         ), '{}'::jsonb)                              AS hist
    FROM pedidos p
    LEFT JOIN usuarios     u  ON u.id  = p.usuario_id
    LEFT JOIN itens_pedido ip ON ip.pedido_id = p.id
    LEFT JOIN produtos     pr ON pr.id = ip.produto_id
   WHERE ${filtro}
   GROUP BY p.id, u.id
   ${ordem}`;

/**
 * Pedidos encerrados (entregues e cancelados) no período escolhido ($1 = 'hoje' | '7' | 'todos').
 * "Encerrado em" = horário em que o pedido entrou no status final (JOIN com historico_status).
 */
const CTE_ENCERRADOS = `
  WITH encerrados AS (
    SELECT p.id, p.status, p.total, MAX(hs.registrado_em) AS encerrado_em
      FROM pedidos p
      JOIN historico_status hs ON hs.pedido_id = p.id AND hs.status = p.status
     WHERE p.status IN ('entregue', 'cancelado')
     GROUP BY p.id
  ),
  periodo AS (
    SELECT * FROM encerrados
     WHERE $1::text = 'todos'
        OR ($1::text = '7'    AND encerrado_em >= now() - interval '7 days')
        OR ($1::text = 'hoje' AND (encerrado_em AT TIME ZONE 'America/Sao_Paulo')::date
                                = (now()        AT TIME ZONE 'America/Sao_Paulo')::date)
  )`;

/** criado_em (Date) → created (milissegundos), o formato que o front-end usa. */
const paraApi = ({ criado_em, ...p }: Omit<PedidoComTotal, 'created'> & { criado_em: Date }): PedidoComTotal => ({
  ...p,
  created: criado_em.getTime(),
});

@Injectable()
export class PedidosService {
  constructor(private readonly db: DbService) {}

  async listar(f: FiltroPedidos = {}) {
    const sts = f.status ? f.status.split(',').map((s) => s.trim()).filter(Boolean) : null;
    const linhas = await this.db.query(
      consultaPedidos(
        `($1::text[] IS NULL OR p.status = ANY($1::text[]))
         AND ($2::text IS NULL OR u.email = $2)
         AND ($3::text IS NULL OR p.usuario_id = $3)`,
      ),
      [sts, f.email ? f.email.toLowerCase() : null, f.usuarioId || null],
    );
    return linhas.map(paraApi);
  }

  async buscar(id: string) {
    const [p] = await this.db.query(consultaPedidos('p.id = $1'), [id]);
    return paraApi(existe(p, 'Pedido'));
  }

  /**
   * Histórico de vendas (RF09): resumo, pedidos encerrados e mais vendidos do período.
   * Tudo calculado no banco com JOIN + GROUP BY.
   */
  async historico(periodoPedido?: string) {
    const periodo = ['hoje', '7', 'todos'].includes(periodoPedido ?? '') ? periodoPedido! : '7';

    const [resumo] = await this.db.query<{ entregues: number; cancelados: number; faturamento: number; ticketMedio: number }>(
      `${CTE_ENCERRADOS}
       SELECT COUNT(*) FILTER (WHERE status = 'entregue')::int                     AS entregues,
              COUNT(*) FILTER (WHERE status = 'cancelado')::int                    AS cancelados,
              COALESCE(SUM(total) FILTER (WHERE status = 'entregue'), 0)           AS faturamento,
              COALESCE(ROUND(AVG(total) FILTER (WHERE status = 'entregue'), 2), 0) AS "ticketMedio"
         FROM periodo`,
      [periodo],
    );

    // mesma consulta do Kanban (pedidos + usuarios + itens_pedido + produtos), só os do período
    const pedidos = (await this.db.query(`${CTE_ENCERRADOS} ${consultaPedidos('p.id IN (SELECT id FROM periodo)')}`, [periodo])).map(paraApi);

    const maisVendidos = await this.db.query<{ produto: string; categoria: string; art: string; unidades: number; receita: number }>(
      `${CTE_ENCERRADOS}
       SELECT ip.nome_produto                        AS produto,
              COALESCE(c.nome, '—')                  AS categoria,
              COALESCE(pr.arte, 'burger-classico')   AS art,
              SUM(ip.quantidade)::int                AS unidades,
              SUM(ip.quantidade * ip.preco_unitario) AS receita
         FROM periodo e
         JOIN pedidos      p  ON p.id = e.id
         JOIN itens_pedido ip ON ip.pedido_id = p.id
         LEFT JOIN produtos   pr ON pr.id = ip.produto_id
         LEFT JOIN categorias c  ON c.id = pr.categoria_id
        WHERE e.status = 'entregue'
        GROUP BY ip.nome_produto, c.nome, pr.arte
        ORDER BY unidades DESC, receita DESC
        LIMIT 5`,
      [periodo],
    );

    return { periodo, resumo, pedidos, maisVendidos };
  }

  /** Normaliza os itens recebidos do front antes de mandar ao banco como JSON. */
  private normalizarItens(itens: CriarPedidoDto['itens']) {
    if (!Array.isArray(itens) || !itens.length) throw new BadRequestException('O pedido precisa de pelo menos um item.');
    return itens.map((i) => {
      const qty = Math.floor(Number(i.qty));
      if (!(qty >= 1)) throw new BadRequestException('Quantidade inválida.');
      return { pid: String(i.pid ?? ''), qty, obs: texto(i.obs).slice(0, 140) };
    });
  }

  /** "150" ou "150,00" → 150. Vazio → null (sem troco). Só vale para dinheiro. */
  private trocoNum(pay: Pagamento, troco: string | undefined) {
    const t = texto(troco).replace(',', '.');
    if (pay !== 'dinheiro' || !t) return null;
    validar({ troco: (isNaN(+t) || +t <= 0) && 'Informe um valor de troco válido.' });
    return +t;
  }

  /**
   * Finalizar pedido (RF04): toda a regra está na procedure sp_finalizar_pedido,
   * que valida, copia endereço/nome/preço, calcula o total e grava o histórico
   * numa transação só. O último parâmetro (INOUT) devolve o id do pedido criado.
   */
  async criar(dto: CriarPedidoDto) {
    validar({ pay: !PAGAMENTOS.includes(dto.pay as Pagamento) && 'Escolha a forma de pagamento.' });
    const itens = this.normalizarItens(dto.itens);
    const troco = this.trocoNum(dto.pay!, dto.troco);
    const [r] = await this.db.query<{ p_pedido_id: string }>(
      'CALL sp_finalizar_pedido($1, $2, $3, $4::numeric, $5::jsonb, NULL)',
      [dto.usuarioId ?? null, dto.enderecoId ?? null, dto.pay, troco, JSON.stringify(itens)],
    );
    return this.buscar(r.p_pedido_id);
  }

  async atualizar(id: string, dto: AtualizarPedidoDto) {
    if (dto.itens !== undefined || dto.pay !== undefined || dto.troco !== undefined) {
      if (dto.pay !== undefined) validar({ pay: !PAGAMENTOS.includes(dto.pay) && 'Forma de pagamento inválida.' });
      await this.db.transacao(async (tx) => {
        const [p] = await tx.query<{ status: StatusPedido; pagamento: Pagamento; troco_para: number | null }>(
          'SELECT status, pagamento, troco_para FROM pedidos WHERE id = $1 FOR UPDATE',
          [id],
        );
        existe(p, 'Pedido');

        if (dto.itens !== undefined) {
          if (p.status !== 'novo') throw new BadRequestException('Só dá para alterar itens de pedidos ainda não confirmados.');
          const itens = this.normalizarItens(dto.itens);
          const produtos = await tx.query<{ id: string; nome: string; ativo: boolean }>(
            'SELECT id, nome, ativo FROM produtos WHERE id = ANY($1::text[])',
            [itens.map((i) => i.pid)],
          );
          for (const i of itens) {
            const prod = produtos.find((x) => x.id === i.pid);
            if (!prod) throw new NotFoundException(`Produto ${i.pid} não encontrado(a).`);
            if (!prod.ativo) throw new BadRequestException(`${prod.nome} está sem estoque.`);
          }
          // regrava os itens com a cópia do nome e do preço atuais e recalcula o subtotal
          await tx.query('DELETE FROM itens_pedido WHERE pedido_id = $1', [id]);
          await tx.query(
            `INSERT INTO itens_pedido (pedido_id, produto_id, nome_produto, preco_unitario, quantidade, observacao)
             SELECT $1, pr.id, pr.nome, pr.preco, (e.item ->> 'qty')::int, e.item ->> 'obs'
               FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS e(item, n)
               JOIN produtos pr ON pr.id = e.item ->> 'pid'
              ORDER BY e.n`,
            [id, JSON.stringify(itens)],
          );
        }

        // Pagamento e troco finais (os que vieram no PATCH ou os atuais)
        const pay = dto.pay ?? p.pagamento;
        const troco =
          dto.pay !== undefined || dto.troco !== undefined
            ? this.trocoNum(pay, dto.troco ?? (p.troco_para === null ? '' : String(p.troco_para)))
            : p.troco_para;

        // Novo total a partir dos itens gravados; o troco precisa cobrir esse total
        const [{ total }] = await tx.query<{ total: number }>(
          `SELECT (SELECT SUM(preco_unitario * quantidade) FROM itens_pedido WHERE pedido_id = $1) + taxa_entrega AS total
             FROM pedidos WHERE id = $1`,
          [id],
        );
        validar({
          troco: troco !== null && troco < total && `O troco deve ser para um valor maior que R$ ${total.toFixed(2).replace('.', ',')}.`,
        });

        await tx.query(
          `UPDATE pedidos
              SET subtotal   = (SELECT SUM(preco_unitario * quantidade) FROM itens_pedido WHERE pedido_id = $1),
                  pagamento  = $2,
                  troco_para = $3
            WHERE id = $1`,
          [id, pay, troco],
        );
      });
    }
    if (dto.status !== undefined) await this.mudarStatus(id, dto.status);
    return this.buscar(id);
  }

  /** UPDATE do status + INSERT no histórico, juntos, pela procedure (que também valida a transição). */
  private async mudarStatus(id: string, status: StatusPedido) {
    validar({ status: !STATUS.includes(status) && 'Status inválido.' });
    await this.db.query('CALL sp_atualizar_status_pedido($1, $2)', [id, status]);
  }

  /** Leva o pedido para a próxima etapa do fluxo (novo → confirmado → preparo → pronto → entrega → entregue). */
  async avancar(id: string) {
    const [p] = await this.db.query<{ status: StatusPedido }>('SELECT status FROM pedidos WHERE id = $1', [id]);
    const i = FLUXO.indexOf(existe(p, 'Pedido').status);
    if (i < 0 || i === FLUXO.length - 1) throw new BadRequestException('Este pedido não tem próxima etapa.');
    await this.mudarStatus(id, FLUXO[i + 1]);
    return this.buscar(id);
  }

  /** Itens e histórico saem junto (ON DELETE CASCADE). */
  async remover(id: string) {
    const [p] = await this.db.query('DELETE FROM pedidos WHERE id = $1 RETURNING id', [id]);
    existe(p, 'Pedido');
    return { ok: true };
  }
}
