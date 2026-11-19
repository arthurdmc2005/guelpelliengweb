// Tipos das entidades. Quando entrar o Postgres, viram as entidades/tabelas do ORM.

export interface Categoria {
  id: string;
  nome: string;
  ativo: boolean;
  ordem: number;
}

export interface Produto {
  id: string;
  nome: string;
  desc: string;
  preco: number;
  cat: string; // id da categoria
  ativo: boolean;
  art: string; // chave da ilustração
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  tel: string;
  senhaHash: string;
}
export type UsuarioPublico = Omit<Usuario, 'senhaHash'>;

export interface Endereco {
  id: string;
  usuarioId: string;
  apelido: string;
  rua: string;
  bairro: string;
  comp: string;
  principal: boolean;
}

export const STATUS = ['novo', 'confirmado', 'preparo', 'pronto', 'entrega', 'entregue', 'cancelado'] as const;
export type StatusPedido = (typeof STATUS)[number];
export const FLUXO: StatusPedido[] = ['novo', 'confirmado', 'preparo', 'pronto', 'entrega', 'entregue'];

export const PAGAMENTOS = ['pix', 'credito', 'debito', 'dinheiro'] as const;
export type Pagamento = (typeof PAGAMENTOS)[number];

export interface ItemPedido {
  pid: string;
  nome: string;
  preco: number;
  qty: number;
  obs: string;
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
  created: number; // timestamp em ms
  hist: Partial<Record<StatusPedido, number>>;
}

export const BAIRROS = ['Centro', 'Palha', 'Rio Grande', 'Consolação', 'Bela Vista', 'Jardim Imperial'];
export const TAXA_ENTREGA = 5;
