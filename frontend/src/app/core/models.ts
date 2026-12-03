// Tipos que espelham as entidades do backend (backend/src/common/entidades.ts)

export interface Categoria {
  id: string;
  nome: string;
  ativo: boolean;
  ordem: number;
  totalProdutos?: number;
}

export interface Produto {
  id: string;
  nome: string;
  desc: string;
  preco: number;
  cat: string;
  ativo: boolean;
  art: string;
}

export type Papel = 'cliente' | 'gerente' | 'cozinha';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  tel: string;
  papel?: Papel;
}

export interface Endereco {
  id: string;
  usuarioId: string;
  apelido: string;
  rua: string;
  bairro: string;
  comp: string;
  principal: boolean;
}

export type StatusPedido = 'novo' | 'confirmado' | 'preparo' | 'pronto' | 'entrega' | 'entregue' | 'cancelado';
export type Pagamento = 'pix' | 'credito' | 'debito' | 'dinheiro';

export interface ItemPedido {
  pid: string;
  nome: string;
  preco: number;
  qty: number;
  obs: string;
  art?: string;
}

export interface Pedido {
  id: string;
  num: number;
  usuarioId: string | null;
  cliente: string;
  email: string;
  bairro: string;
  rua: string;
  itens: ItemPedido[];
  pay: Pagamento;
  troco: string;
  status: StatusPedido;
  created: number;
  hist: Partial<Record<StatusPedido, number>>;
  total: number;
}

/** Item do carrinho: fica só no front (some ao dar F5). */
export interface ItemCarrinho {
  k: string;
  pid: string;
  qty: number;
  obs: string;
}

/** GET /api/pedidos/historico: tudo calculado no banco. */
export interface HistoricoVendas {
  periodo: 'hoje' | '7' | 'todos';
  resumo: { entregues: number; cancelados: number; faturamento: number; ticketMedio: number };
  pedidos: Pedido[];
  maisVendidos: { produto: string; categoria: string; art: string; unidades: number; receita: number }[];
}
