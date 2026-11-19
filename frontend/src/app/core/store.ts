import { computed, inject, Injectable, signal } from '@angular/core';
import { Api, ApiError } from './api.service';
import { uid } from './format';
import type { Categoria, Endereco, ItemCarrinho, Produto, Usuario } from './models';

/**
 * Estado compartilhado do front. Fica só na memória: dar F5 zera carrinho e login
 * (por enquanto é assim mesmo, até entrar o banco/autenticação de verdade).
 */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly api = inject(Api);

  // catálogo (vem do backend)
  readonly produtos = signal<Produto[]>([]);
  readonly categorias = signal<Categoria[]>([]);

  // sessão do cliente
  readonly usuario = signal<Usuario | null>(null);
  readonly enderecos = signal<Endereco[]>([]);
  /** Rota para voltar depois do login (ex.: checkout). */
  pendente: string | null = null;

  // carrinho (CRUD local)
  readonly carrinho = signal<ItemCarrinho[]>([]);
  readonly qtdCarrinho = computed(() => this.carrinho().reduce((s, i) => s + i.qty, 0));
  readonly subtotal = computed(() => this.carrinho().reduce((s, i) => s + i.qty * (this.produto(i.pid)?.preco ?? 0), 0));

  // interface
  readonly sheet = signal<{ id: string; qty: number; obs: string } | null>(null);
  readonly mapa = signal(false);
  readonly toastMsg = signal('');
  readonly toastVisivel = signal(false);
  private toastT?: ReturnType<typeof setTimeout>;

  produto = (id: string) => this.produtos().find((p) => p.id === id);
  categoria = (id: string) => this.categorias().find((c) => c.id === id);

  async carregarCatalogo() {
    try {
      const [ps, cs] = await Promise.all([this.api.produtos.listar(), this.api.categorias.listar()]);
      this.produtos.set(ps);
      this.categorias.set(cs);
    } catch (e) {
      this.erro(e);
    }
  }

  toast(msg: string) {
    this.toastMsg.set(msg);
    this.toastVisivel.set(true);
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => this.toastVisivel.set(false), 2600);
  }

  /** Mostra o erro da API num toast e devolve os erros por campo. */
  erro(e: unknown): Record<string, string> {
    if (e instanceof ApiError) {
      const campos = Object.values(e.erros);
      this.toast(campos.length ? 'Confira os campos destacados' : e.message);
      return e.erros;
    }
    console.error(e);
    this.toast('Algo deu errado.');
    return {};
  }

  // ----- carrinho -----
  adicionar(pid: string, qty: number, obs = '') {
    obs = obs.trim();
    const lista = this.carrinho();
    const ex = lista.find((i) => i.pid === pid && i.obs === obs);
    this.carrinho.set(ex ? lista.map((i) => (i === ex ? { ...i, qty: i.qty + qty } : i)) : [...lista, { k: uid(), pid, qty, obs }]);
  }
  alterarItem(k: string, mud: Partial<ItemCarrinho>) {
    this.carrinho.update((l) => l.map((i) => (i.k === k ? { ...i, ...mud } : i)));
  }
  removerItem(k: string) {
    this.carrinho.update((l) => l.filter((i) => i.k !== k));
  }

  // ----- sessão -----
  async entrar(u: Usuario) {
    this.usuario.set(u);
    this.enderecos.set(await this.api.enderecos.listar(u.id));
  }
  sair() {
    this.usuario.set(null);
    this.enderecos.set([]);
  }
  async recarregarEnderecos() {
    const u = this.usuario();
    if (u) this.enderecos.set(await this.api.enderecos.listar(u.id));
  }
}
