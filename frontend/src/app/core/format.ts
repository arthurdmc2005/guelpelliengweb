import type { Pagamento, StatusPedido } from './models';

export const MIN = 60_000;
export const TAXA = 5;
export const BAIRROS = ['Centro', 'Palha', 'Rio Grande', 'Consolação', 'Bela Vista', 'Jardim Imperial'];

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const hm = (ts: number) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const dm = (ts: number) => new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const ago = (ts: number) => {
  const m = Math.max(0, Math.round((Date.now() - ts) / MIN));
  return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};
export const mins = (ts: number) => Math.max(0, Math.floor((Date.now() - ts) / MIN));
export const pad = (n: number) => String(n).padStart(4, '0');
export const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
export const uid = () => Math.random().toString(36).slice(2, 9);
export const first = (n: string) => String(n || '').trim().split(/\s+/)[0];
export const qtdItens = (itens: { qty: number }[]) => itens.reduce((s, i) => s + i.qty, 0);

export const PAYS: Record<Pagamento, [string, string, string]> = {
  pix: ['Pix', 'Pague agora pelo app', 'pix'],
  credito: ['Cartão de crédito', 'Na entrega, maquininha', 'card'],
  debito: ['Cartão de débito', 'Na entrega, maquininha', 'card'],
  dinheiro: ['Dinheiro', 'Informe se precisa de troco', 'cash'],
};
export const PAY_KEYS = Object.keys(PAYS) as Pagamento[];
export const payLabel = (o: { pay: Pagamento; troco: string }) =>
  PAYS[o.pay][0] + (o.pay === 'dinheiro' && o.troco ? ` (troco p/ ${brl(+o.troco)})` : '');

export const ST: Record<StatusPedido, string> = {
  novo: 'Novo', confirmado: 'Confirmado', preparo: 'Em preparo', pronto: 'Pronto',
  entrega: 'Saiu para entrega', entregue: 'Entregue', cancelado: 'Cancelado',
};
export const NEXT: Partial<Record<StatusPedido, [StatusPedido, string]>> = {
  novo: ['confirmado', 'Confirmar'], confirmado: ['preparo', 'Iniciar preparo'], preparo: ['pronto', 'Marcar pronto'],
  pronto: ['entrega', 'Despachar'], entrega: ['entregue', 'Confirmar entrega'],
};
export const COLS: [StatusPedido, string, string, string][] = [
  ['novo', 'Novos', 'Aguardando confirmação', '#FF3F0F'],
  ['confirmado', 'Confirmados', 'Na fila da cozinha', '#FFB31F'],
  ['preparo', 'Em preparo', 'Na chapa', '#F07A1F'],
  ['pronto', 'Prontos', 'Aguardando entregador', '#1C8A52'],
  ['entrega', 'Em entrega', 'A caminho do cliente', '#2A1610'],
];
export const STEPS: [StatusPedido, string, string][] = [
  ['novo', 'Pedido enviado', 'receipt'], ['confirmado', 'Confirmado pela loja', 'check'], ['preparo', 'Em preparo', 'flame'],
  ['entrega', 'Saiu para entrega', 'truck'], ['entregue', 'Entregue', 'home'],
];
export const STEP_IDX: Partial<Record<StatusPedido, number>> = { novo: 0, confirmado: 1, preparo: 2, pronto: 2, entrega: 3, entregue: 4 };
export const TRACK: Record<StatusPedido, [string, string]> = {
  novo: ['Pedido enviado!', 'Aguardando a loja confirmar'], confirmado: ['Confirmado!', 'A cozinha já recebeu seu pedido'],
  preparo: ['Na chapa!', 'Seu pedido está sendo preparado'], pronto: ['Prontinho!', 'Aguardando o entregador'],
  entrega: ['A caminho!', 'O entregador saiu com seu pedido'], entregue: ['Entregue', 'Bom apetite!'],
  cancelado: ['Cancelado', 'A loja cancelou este pedido'],
};
export const chipClass = (st: StatusPedido) => (st === 'entregue' ? 'chip-ok' : st === 'cancelado' ? 'chip-bad' : 'chip-off');
