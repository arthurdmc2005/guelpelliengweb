import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { TAXA } from '../core/format';
import type { ItemCarrinho } from '../core/models';
import { SVG } from '../shared/svg.components';
import { Band, Empty } from './ui';

/** RF03 — carrinho (CRUD local: adiciona, altera quantidade/observação, remove). */
@Component({
  selector: 'dg-carrinho',
  imports: [CurrencyPipe, FormsModule, RouterLink, Band, Empty, ...SVG],
  template: `
    @if (!store.carrinho().length) {
      <dg-band titulo="Seu carrinho" voltar="/" />
      <div class="wrap page"><dg-empty titulo="Carrinho vazio" texto="Escolha um burger no cardápio para começar." /></div>
    } @else {
      <dg-band titulo="Seu carrinho" voltar="/">
        <p class="band-sub">{{ store.qtdCarrinho() }} {{ store.qtdCarrinho() > 1 ? 'itens' : 'item' }} · entrega em Diamantina</p>
      </dg-band>
      <div class="wrap page">
        <div class="two">
          <div class="box">
            @for (it of store.carrinho(); track it.k) {
              @if (store.produto(it.pid); as p) {
                <div class="citem">
                  <span class="art"><svg [dgArt]="p.art"></svg></span>
                  <div>
                    <div class="row" style="align-items: flex-start">
                      <b>{{ p.nome }}</b>
                      <button class="icon-ghost" (click)="remover(it)" [attr.aria-label]="'Remover ' + p.nome"><svg dgIcon="trash"></svg></button>
                    </div>
                    @if (editando() === it.k) {
                      <div class="obs-edit">
                        <input class="inp" maxlength="140" [(ngModel)]="obsTemp" placeholder="Observação" (keydown.enter)="salvarObs(it)" />
                        <button class="btn-line" (click)="salvarObs(it)">Salvar</button>
                      </div>
                    } @else if (it.obs) {
                      <p class="obs">Obs.: {{ it.obs }}</p>
                    }
                    <div class="row" style="margin-top: 10px">
                      <span class="stepper">
                        <button (click)="qtd(it, -1)" aria-label="Diminuir" [disabled]="it.qty <= 1"><svg dgIcon="minus"></svg></button>
                        <output>{{ it.qty }}</output>
                        <button (click)="qtd(it, 1)" aria-label="Aumentar"><svg dgIcon="plus"></svg></button>
                      </span>
                      <b class="num">{{ it.qty * p.preco | currency: 'BRL' }}</b>
                    </div>
                    @if (editando() !== it.k) {
                      <button class="link" (click)="editarObs(it)" style="margin-top: 8px">{{ it.obs ? 'Editar observação' : 'Adicionar observação' }}</button>
                    }
                  </div>
                </div>
              }
            }
            <button class="link" routerLink="/">+ Adicionar mais itens</button>
          </div>
          <div class="col-stack aside-sticky">
            <div class="box sum">
              <h3><svg dgIcon="receipt"></svg>Resumo</h3>
              <div><span>Subtotal</span><span class="num">{{ store.subtotal() | currency: 'BRL' }}</span></div>
              <div><span>Taxa de entrega</span><span class="num">{{ taxa | currency: 'BRL' }}</span></div>
              <div class="tot"><span>Total</span><span class="num">{{ store.subtotal() + taxa | currency: 'BRL' }}</span></div>
            </div>
            <button class="btn-fire" (click)="continuar()"><span>Continuar</span><span class="num">{{ store.subtotal() + taxa | currency: 'BRL' }}</span></button>
          </div>
        </div>
      </div>
    }
  `,
})
export class Carrinho {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  protected readonly taxa = TAXA;
  protected readonly editando = signal<string | null>(null);
  protected obsTemp = '';

  protected qtd(it: ItemCarrinho, d: number) {
    this.store.alterarItem(it.k, { qty: Math.max(1, it.qty + d) });
  }
  protected remover(it: ItemCarrinho) {
    this.store.removerItem(it.k);
    this.store.toast('Item removido');
  }
  protected editarObs(it: ItemCarrinho) {
    this.obsTemp = it.obs;
    this.editando.set(it.k);
  }
  protected salvarObs(it: ItemCarrinho) {
    this.store.alterarItem(it.k, { obs: this.obsTemp.trim() });
    this.editando.set(null);
  }
  protected continuar() {
    if (!this.store.usuario()) {
      this.store.pendente = '/checkout';
      this.router.navigateByUrl('/login');
    } else this.router.navigateByUrl('/checkout');
  }
}
