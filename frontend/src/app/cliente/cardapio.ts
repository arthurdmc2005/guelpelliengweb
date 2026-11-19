import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Store } from '../core/store';
import { first, TAXA } from '../core/format';
import type { Produto } from '../core/models';
import { SVG } from '../shared/svg.components';

/** RF02 — cardápio por categorias (lê produtos e categorias do backend). */
@Component({
  selector: 'dg-cardapio',
  imports: [CurrencyPipe, ...SVG],
  template: `
    <section class="hero">
      <div class="hero-bg" aria-hidden="true"><dg-bigflame /></div>
      <div class="wrap hero-in">
        <div>
          <span class="hero-k">Burgers na chapa · Diamantina</span>
          <h1>{{ store.usuario() ? 'Olá, ' + first(store.usuario()!.nome) + '! Bateu a fome?' : 'Bateu a fome?' }}</h1>
          <p>Hambúrgueres artesanais grelhados na hora e entregues quentinhos na sua casa.</p>
          <div class="hchips">
            <span class="hchip"><i class="dot-ok"></i>Aberto até 23h</span>
            <span class="hchip"><svg dgIcon="clock"></svg> 35–50 min</span>
            <span class="hchip"><svg dgIcon="truck"></svg> Entrega {{ taxa | currency: 'BRL' }}</span>
          </div>
        </div>
        <div class="hero-art"><img src="hero.webp" alt="Hambúrguer duplo com queijo, alface, tomate e cebola roxa" width="402" height="532" /></div>
      </div>
      <div class="flames"></div>
    </section>

    <nav class="cats" aria-label="Categorias">
      <div class="wrap cats-in">
        <button class="cat" (click)="filtro.set('todas')" [attr.aria-pressed]="filtro() === 'todas'">Tudo</button>
        @for (c of ativas(); track c.id) {
          <button class="cat" (click)="filtro.set(c.id)" [attr.aria-pressed]="filtro() === c.id">{{ c.nome }}</button>
        }
      </div>
    </nav>

    <div class="wrap page" [class.with-bar]="store.carrinho().length">
      @for (sec of secoes(); track sec.c.id) {
        <section class="menu-sec">
          <div class="sec-t"><h2>{{ sec.c.nome }}</h2><small>{{ sec.ps.length }} {{ sec.ps.length > 1 ? 'itens' : 'item' }}</small></div>
          <div class="plist">
            @for (p of sec.ps; track p.id) {
              <article class="pcard" [class.off]="!p.ativo">
                <button class="pcard-main" (click)="abrir(p)">
                  <span class="art"><svg [dgArt]="p.art"></svg></span>
                  <span class="ptext"><span class="pname">{{ p.nome }}</span><span class="pdesc">{{ p.desc }}</span></span>
                </button>
                <div class="pfoot">
                  <span class="pprice">{{ p.preco | currency: 'BRL' }}</span>
                  @if (p.ativo) {
                    <button class="add" (click)="rapido(p)" [attr.aria-label]="'Adicionar ' + p.nome"><svg dgIcon="plus"></svg></button>
                  } @else {
                    <span class="soldout">Esgotado</span>
                  }
                </div>
              </article>
            }
          </div>
        </section>
      } @empty {
        <p class="muted" style="padding: 40px 0; text-align: center">Carregando cardápio…</p>
      }
    </div>
  `,
})
export class Cardapio {
  protected readonly store = inject(Store);
  protected readonly first = first;
  protected readonly taxa = TAXA;
  protected readonly filtro = signal('todas');

  constructor() {
    this.store.carregarCatalogo(); // sempre busca a versão mais nova do backend
  }

  protected readonly ativas = computed(() => this.store.categorias().filter((c) => c.ativo));
  protected readonly secoes = computed(() => {
    const f = this.filtro();
    return this.ativas()
      .filter((c) => f === 'todas' || c.id === f)
      .map((c) => ({ c, ps: this.store.produtos().filter((p) => p.cat === c.id) }))
      .filter((s) => s.ps.length);
  });

  protected abrir(p: Produto) {
    this.store.sheet.set({ id: p.id, qty: 1, obs: '' });
  }
  protected rapido(p: Produto) {
    this.store.adicionar(p.id, 1);
    this.store.toast(`${p.nome} no carrinho`);
  }
}
