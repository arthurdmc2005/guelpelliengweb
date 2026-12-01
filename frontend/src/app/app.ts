import { afterNextRender, Component, computed, DOCUMENT, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Store } from './core/store';
import { SVG } from './shared/svg.components';

type Modo = 'cliente' | 'gestao' | 'cozinha';

const CLIENT: [string, string, string][] = [
  ['/', 'Cardápio por categorias', 'RF02'], ['produto', 'Detalhe do produto', 'RF03'], ['/carrinho', 'Carrinho de compras', 'RF03'],
  ['/login', 'Entrar e criar conta', 'RF01 · RNF03'], ['/checkout', 'Finalizar pedido', 'RF04'], ['/pedidos', 'Acompanhar pedido', 'RF05 · RNF02'],
  ['/conta', 'Minha conta e endereços', 'RF01'],
];
const ADMIN: [string, string, string][] = [
  ['/gestao', 'Painel Kanban de pedidos', 'RF06'], ['/gestao/produtos', 'Produtos', 'RF07'],
  ['/gestao/categorias', 'Categorias', 'RF08'], ['/gestao/historico', 'Histórico de vendas', 'RF09'],
];
const KITCHEN: [string, string, string][] = [['/cozinha', 'Tela da cozinha', 'RF06 · RNF02']];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ...SVG],
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  private readonly topbar = viewChild.required<ElementRef<HTMLElement>>('topbar');

  private readonly url = signal('/');
  protected readonly modo = computed<Modo>(() => (this.url().startsWith('/gestao') ? 'gestao' : this.url().startsWith('/cozinha') ? 'cozinha' : 'cliente'));
  private readonly ultima: Record<Modo, string> = { cliente: '/', gestao: '/gestao', cozinha: '/cozinha' };

  protected readonly grupos = [
    { t: 'Cliente · nível básico', itens: CLIENT, inicio: 1 },
    { t: 'Atendente e gerente · nível administrativo', itens: ADMIN, inicio: 8 },
    { t: 'Cozinha · nível operacional', itens: KITCHEN, inicio: 12 },
  ];

  constructor() {
    this.store.carregarCatalogo();
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.url.set(e.urlAfterRedirects);
      this.ultima[this.modo()] = e.urlAfterRedirects;
      this.store.mapa.set(false);
      window.scrollTo(0, 0);
    });
    effect(() => (this.doc.body.className = 'mode-' + this.modo()));
    // mede a barra do topo para o CSS (sticky do cabeçalho do cliente)
    afterNextRender(() => {
      const el = this.topbar().nativeElement;
      new ResizeObserver(() => this.doc.documentElement.style.setProperty('--topbar-h', el.offsetHeight + 'px')).observe(el);
    });
  }

  protected irModo(m: Modo) {
    this.router.navigateByUrl(this.ultima[m]);
  }

  protected abrirTela(rota: string) {
    this.store.mapa.set(false);
    if (rota === 'produto') {
      const p = this.store.produtos().find((x) => x.ativo);
      this.router.navigateByUrl('/').then(() => p && this.store.sheet.set({ id: p.id, qty: 1, obs: '' }));
    } else this.router.navigateByUrl(rota);
  }

  protected onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.store.mapa()) this.store.mapa.set(false);
  }
}
