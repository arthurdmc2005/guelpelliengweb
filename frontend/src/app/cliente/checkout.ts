import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { brl, PAY_KEYS, PAYS, TAXA } from '../core/format';
import type { Pagamento } from '../core/models';
import { SVG } from '../shared/svg.components';
import { Band, Empty } from './ui';
import { EnderecoForm } from './endereco-form';

/** RF04 — finalizar pedido (cria o pedido no backend: POST /api/pedidos). */
@Component({
  selector: 'dg-checkout',
  imports: [CurrencyPipe, FormsModule, Band, Empty, EnderecoForm, ...SVG],
  template: `
    @if (!store.carrinho().length) {
      <dg-band titulo="Finalizar pedido" voltar="/carrinho" />
      <div class="wrap page"><dg-empty art="combo-classico" titulo="Nada para finalizar" texto="Seu carrinho está vazio." /></div>
    } @else {
      <dg-band titulo="Finalizar pedido" voltar="/carrinho"><p class="band-sub">Confira o endereço e escolha como pagar</p></dg-band>
      <div class="wrap page">
        <div class="two">
          <div class="col-stack">
            <div class="box">
              <h3><svg dgIcon="pin"></svg>Entregar em</h3>
              @if (store.enderecos().length) {
                <div class="opts g2" role="radiogroup" aria-label="Endereço">
                  @for (a of store.enderecos(); track a.id) {
                    <label class="opt">
                      <input type="radio" name="co-addr" [value]="a.id" [checked]="endSel() === a.id" (change)="escolherEnd(a.id)" />
                      <span><b>{{ a.apelido }}</b><span>{{ a.rua }} · {{ a.bairro }}</span></span><svg dgIcon="home"></svg>
                    </label>
                  }
                </div>
              } @else {
                <p class="muted">Você ainda não tem endereços salvos.</p>
              }
              @if (err()['enderecoId']) { <span class="err">{{ err()['enderecoId'] }}</span> }
              @if (novoEnd()) {
                <dg-endereco-form (salvo)="novoEnd.set(false); escolherEnd($event.id)" (cancelado)="novoEnd.set(false)" />
              } @else {
                <button class="link" (click)="novoEnd.set(true)">+ Adicionar novo endereço</button>
              }
            </div>
            <div class="box">
              <h3><svg dgIcon="card"></svg>Pagamento</h3>
              <div class="opts g2" role="radiogroup" aria-label="Forma de pagamento">
                @for (k of payKeys; track k) {
                  <label class="opt">
                    <input type="radio" name="co-pay" [value]="k" [checked]="pay() === k" (change)="escolherPay(k)" />
                    <span><b>{{ pays[k][0] }}</b><span>{{ pays[k][1] }}</span></span><svg [dgIcon]="pays[k][2]"></svg>
                  </label>
                }
              </div>
              @if (pay() === 'dinheiro') {
                <div class="field" style="max-width: 280px">
                  <label for="co-troco">Troco para quanto? <small>(opcional)</small></label>
                  <input class="inp" id="co-troco" inputmode="decimal" [(ngModel)]="troco" placeholder="Ex.: 150" [attr.aria-invalid]="err()['troco'] ? true : null" />
                  @if (err()['troco']) { <span class="err">{{ err()['troco'] }}</span> }
                </div>
              }
              @if (err()['pay']) { <span class="err">{{ err()['pay'] }}</span> }
            </div>
          </div>
          <div class="col-stack aside-sticky">
            <div class="box sum">
              <h3><svg dgIcon="receipt"></svg>Resumo</h3>
              @for (it of store.carrinho(); track it.k) {
                <div><span>{{ it.qty }}× {{ store.produto(it.pid)?.nome }}</span><span class="num">{{ it.qty * (store.produto(it.pid)?.preco ?? 0) | currency: 'BRL' }}</span></div>
              }
              <div style="border-top: 1px dashed var(--line-2); padding-top: 8px"></div>
              <div><span>Subtotal</span><span class="num">{{ store.subtotal() | currency: 'BRL' }}</span></div>
              <div><span>Taxa de entrega</span><span class="num">{{ taxa | currency: 'BRL' }}</span></div>
              <div class="tot"><span>Total</span><span class="num">{{ total() | currency: 'BRL' }}</span></div>
            </div>
            <button class="btn-fire" (click)="confirmar()" [disabled]="enviando()"><span>{{ enviando() ? 'Enviando…' : 'Confirmar pedido' }}</span><span class="num">{{ total() | currency: 'BRL' }}</span></button>
          </div>
        </div>
      </div>
    }
  `,
})
export class Checkout {
  protected readonly store = inject(Store);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly taxa = TAXA;
  protected readonly pays = PAYS;
  protected readonly payKeys = PAY_KEYS;

  protected readonly escolhido = signal<string | null>(null);
  /** Endereço escolhido; por padrão o principal. */
  protected readonly endSel = computed(() => {
    const lista = this.store.enderecos();
    const e = this.escolhido();
    if (e && lista.some((x) => x.id === e)) return e;
    return (lista.find((x) => x.principal) ?? lista[0])?.id ?? null;
  });
  protected readonly pay = signal<Pagamento | null>(null);
  protected readonly novoEnd = signal(false);
  protected readonly err = signal<Record<string, string>>({});
  protected readonly enviando = signal(false);
  protected readonly total = computed(() => this.store.subtotal() + TAXA);
  protected troco = '';

  constructor() {
    if (!this.store.usuario()) {
      this.store.pendente = '/checkout';
      this.router.navigateByUrl('/login');
    }
  }

  protected escolherEnd(id: string) {
    this.escolhido.set(id);
    this.err.update(({ enderecoId: _, ...r }) => r);
  }
  protected escolherPay(k: Pagamento) {
    this.pay.set(k);
    this.err.update(({ pay: _, ...r }) => r);
  }

  protected async confirmar() {
    const u = this.store.usuario();
    if (!u) return;
    const err: Record<string, string> = {};
    if (!this.endSel()) err['enderecoId'] = 'Escolha ou cadastre um endereço de entrega.';
    if (!this.pay()) err['pay'] = 'Escolha a forma de pagamento.';
    const tr = this.troco.replace(',', '.').trim();
    if (this.pay() === 'dinheiro' && tr && (isNaN(+tr) || +tr < this.total())) err['troco'] = `O troco deve ser para um valor maior que ${brl(this.total())}.`;
    this.err.set(err);
    if (Object.keys(err).length) return this.store.toast('Confira os campos destacados');

    this.enviando.set(true);
    try {
      const pedido = await this.api.pedidos.criar({
        usuarioId: u.id, enderecoId: this.endSel()!, pay: this.pay()!, troco: tr,
        itens: this.store.carrinho().map((i) => ({ pid: i.pid, qty: i.qty, obs: i.obs })),
      });
      this.store.carrinho.set([]);
      await this.router.navigateByUrl('/pedidos/' + pedido.id);
      this.store.toast('Pedido enviado para a DarkGrill!');
    } catch (e) {
      this.err.set(this.store.erro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
