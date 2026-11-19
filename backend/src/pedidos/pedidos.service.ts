import { BadRequestException, Injectable } from '@nestjs/common';
import { FLUXO, PAGAMENTOS, STATUS, TAXA_ENTREGA } from '../common/entidades.js';
import type { Pagamento, Pedido, StatusPedido } from '../common/entidades.js';
import { existe, novoId, texto, validar } from '../common/util.js';
import { MemoriaService } from '../database/memoria.service.js';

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

export const totalPedido = (p: Pedido) => p.itens.reduce((s, i) => s + i.qty * i.preco, 0) + TAXA_ENTREGA;

@Injectable()
export class PedidosService {
  constructor(private readonly db: MemoriaService) {}

  private comTotal = (p: Pedido) => ({ ...p, total: totalPedido(p) });

  listar(f: FiltroPedidos = {}) {
    const sts = f.status ? f.status.split(',') : null;
    return this.db.pedidos
      .filter((p) => (!sts || sts.includes(p.status)) && (!f.email || p.email === f.email.toLowerCase()) && (!f.usuarioId || p.usuarioId === f.usuarioId))
      .sort((a, b) => b.created - a.created)
      .map(this.comTotal);
  }

  private achar(id: string) {
    return existe(this.db.pedidos.find((p) => p.id === id), 'Pedido');
  }

  buscar(id: string) {
    return this.comTotal(this.achar(id));
  }

  /** Monta os itens copiando nome e preço atuais do produto (o pedido guarda o preço da época). */
  private montarItens(itens: CriarPedidoDto['itens']) {
    if (!Array.isArray(itens) || !itens.length) throw new BadRequestException('O pedido precisa de pelo menos um item.');
    return itens.map((i) => {
      const p = existe(this.db.produtos.find((x) => x.id === i.pid), `Produto ${i.pid}`);
      if (!p.ativo) throw new BadRequestException(`${p.nome} está sem estoque.`);
      const qty = Math.floor(Number(i.qty));
      if (!(qty >= 1)) throw new BadRequestException('Quantidade inválida.');
      return { pid: p.id, nome: p.nome, preco: p.preco, qty, obs: texto(i.obs).slice(0, 140) };
    });
  }

  private validarTroco(pay: Pagamento, troco: string, total: number) {
    const t = texto(troco).replace(',', '.');
    validar({ troco: pay === 'dinheiro' && !!t && (isNaN(+t) || +t < total) && `O troco deve ser para um valor maior que R$ ${total.toFixed(2).replace('.', ',')}.` });
    return pay === 'dinheiro' ? t : '';
  }

  criar(dto: CriarPedidoDto) {
    const u = this.db.usuarios.find((x) => x.id === dto.usuarioId);
    const end = this.db.enderecos.find((e) => e.id === dto.enderecoId && e.usuarioId === dto.usuarioId);
    validar({
      usuarioId: !u && 'Entre na sua conta para pedir.',
      enderecoId: !end && 'Escolha ou cadastre um endereço de entrega.',
      pay: !PAGAMENTOS.includes(dto.pay as Pagamento) && 'Escolha a forma de pagamento.',
    });
    const itens = this.montarItens(dto.itens);
    const total = itens.reduce((s, i) => s + i.qty * i.preco, 0) + TAXA_ENTREGA;
    const troco = this.validarTroco(dto.pay!, dto.troco ?? '', total);
    const agora = Date.now();
    const pedido: Pedido = {
      id: novoId('o'), num: this.db.proximoNumero++, usuarioId: u!.id, cliente: u!.nome, email: u!.email,
      bairro: end!.bairro, rua: end!.rua, itens, pay: dto.pay!, troco, status: 'novo', created: agora, hist: { novo: agora },
    };
    this.db.pedidos.push(pedido);
    return this.comTotal(pedido);
  }

  atualizar(id: string, dto: AtualizarPedidoDto) {
    const p = this.achar(id);
    if (dto.itens !== undefined) {
      if (p.status !== 'novo') throw new BadRequestException('Só dá para alterar itens de pedidos ainda não confirmados.');
      p.itens = this.montarItens(dto.itens);
    }
    if (dto.pay !== undefined) {
      validar({ pay: !PAGAMENTOS.includes(dto.pay) && 'Forma de pagamento inválida.' });
      p.pay = dto.pay;
    }
    if (dto.pay !== undefined || dto.troco !== undefined) p.troco = this.validarTroco(p.pay, dto.troco ?? p.troco, totalPedido(p));
    if (dto.status !== undefined) this.mudarStatus(p, dto.status);
    return this.comTotal(p);
  }

  private mudarStatus(p: Pedido, status: StatusPedido) {
    validar({ status: !STATUS.includes(status) && 'Status inválido.' });
    if (status === 'cancelado' && p.status === 'entregue') throw new BadRequestException('Pedido já entregue não pode ser cancelado.');
    p.status = status;
    p.hist[status] = Date.now();
  }

  /** Leva o pedido para a próxima etapa do fluxo (novo → confirmado → preparo → pronto → entrega → entregue). */
  avancar(id: string) {
    const p = this.achar(id);
    const i = FLUXO.indexOf(p.status);
    if (i < 0 || i === FLUXO.length - 1) throw new BadRequestException('Este pedido não tem próxima etapa.');
    this.mudarStatus(p, FLUXO[i + 1]);
    return this.comTotal(p);
  }

  remover(id: string) {
    this.achar(id);
    this.db.pedidos = this.db.pedidos.filter((p) => p.id !== id);
    return { ok: true };
  }
}
