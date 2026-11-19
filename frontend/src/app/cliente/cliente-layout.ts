import { afterNextRender, Component, computed, DOCUMENT, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { Store } from '../core/store';
import { first } from '../core/format';
import { SVG } from '../shared/svg.components';

@Component({
  selector: 'dg-cliente-layout',
  imports: [RouterOutlet, RouterLink, CurrencyPipe, FormsModule, ...SVG],
  templateUrl: './cliente-layout.html',
})
export class ClienteLayout {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  private readonly ctop = viewChild.required<ElementRef<HTMLElement>>('ctop');

  protected readonly url = signal(this.router.url);
  protected readonly first = first;

  protected readonly nav = computed(() => {
    const u = this.store.usuario();
    return [
      ['/', 'Cardápio'],
      ['/pedidos', 'Meus pedidos'],
      [u ? '/conta' : '/login', u ? `Olá, ${first(u.nome)}` : 'Entrar'],
    ] as const;
  });
  protected readonly bnav = [
    ['/', 'Cardápio', 'burger'], ['/carrinho', 'Carrinho', 'bag'], ['/pedidos', 'Pedidos', 'receipt'], ['/conta', 'Conta', 'user'],
  ] as const;

  /** Item do menu de baixo que fica marcado. */
  protected readonly atual = computed(() => {
    const u = this.url().split('?')[0];
    if (u === '/checkout') return '/carrinho';
    if (u === '/login') return '/conta';
    if (u.startsWith('/pedidos')) return '/pedidos';
    return u;
  });
  protected readonly produtoSheet = computed(() => {
    const s = this.store.sheet();
    return s ? this.store.produto(s.id) : undefined;
  });

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.url.set(e.urlAfterRedirects);
      this.store.sheet.set(null);
    });
    afterNextRender(() => {
      const el = this.ctop().nativeElement;
      new ResizeObserver(() => this.doc.documentElement.style.setProperty('--ctop-h', el.offsetHeight + 'px')).observe(el);
    });
  }

  protected qtdSheet(d: number) {
    this.store.sheet.update((s) => (s ? { ...s, qty: Math.max(1, s.qty + d) } : s));
  }
  protected obsSheet(v: string) {
    this.store.sheet.update((s) => (s ? { ...s, obs: v } : s));
  }
  protected adicionarSheet() {
    const s = this.store.sheet(), p = this.produtoSheet();
    if (!s || !p) return;
    this.store.adicionar(p.id, s.qty, s.obs);
    this.store.sheet.set(null);
    this.store.toast(`${p.nome} no carrinho`);
  }
  protected onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') this.store.sheet.set(null);
  }
}
