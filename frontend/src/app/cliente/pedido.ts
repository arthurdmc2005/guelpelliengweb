import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { chipClass, dm, hm, MIN, pad, payLabel, qtdItens, ST, STEP_IDX, STEPS, TAXA, TRACK } from '../core/format';
import type { Pedido } from '../core/models';
import { SVG } from '../shared/svg.components';
import { Band, Empty } from './ui';

/** RF05 — acompanhar pedido. Atualiza sozinho a cada 4 s (RNF02) consultando o backend. */
@Component({
  selector: 'dg-pedido',
  imports: [CurrencyPipe, Band, Empty, ...SVG],
  template: `
    @if (!store.usuario()) {
      <dg-band titulo="Meus pedidos" />
      <div class="wrap page"><dg-empty art="combo-classico" titulo="Entre para ver" texto="Seus pedidos aparecem aqui depois que você entra na sua conta." botao="Entrar" destino="/login" /></div>
    } @else if (!atual()) {
      <dg-band titulo="Meus pedidos" />
      <div class="wrap page">
        @if (carregado()) {
          <dg-empty titulo="Nenhum pedido ainda" texto="Quando você fizer um pedido, o status aparece aqui em tempo real." />
        }
      </div>
    } @else {
      @let o = atual()!;
      @let canc = o.status === 'cancelado';
      @let done = o.status === 'entregue';
      <dg-band [titulo]="'Pedido #' + pad(o.num)">
        <p class="big">{{ track[o.status][0] }}</p>
        <p class="band-sub">{{ track[o.status][1] }}</p>
        @if (!done && !canc) {
          <span class="eta"><svg dgIcon="clock"></svg> Previsão de entrega: {{ hm(o.created + 35 * min) }} – {{ hm(o.created + 50 * min) }}</span>
        }
      </dg-band>
      <div class="wrap page">
        <div class="two">
          <div class="col-stack">
            @if (canc) {
              <p class="cancel-box">Este pedido foi cancelado às {{ hm(o.hist.cancelado!) }}. Nenhum valor foi cobrado.</p>
            } @else {
              <div class="box">
                <h3><svg dgIcon="flame"></svg>Andamento</h3>
                <ol class="steps">
                  @for (s of passos(); track s.k) {
                    <li class="st" [class]="s.cls"><i><svg [dgIcon]="s.icon"></svg></i><div><b>{{ s.label }}</b><span>{{ s.sub }}</span></div></li>
                  }
                </ol>
              </div>
            }
            @if (!done && !canc) {
              <div class="demo">
                <p><strong>Tempo real (RNF02):</strong> avance este pedido em <strong>Gestão</strong> ou na tela da <strong>Cozinha</strong> e o status muda aqui sem recarregar a página.</p>
                <button class="btn-line" (click)="simular(o)"><svg dgIcon="flame"></svg> Simular próxima etapa</button>
              </div>
            }
          </div>
          <div class="col-stack">
            <div class="box sum">
              <h3><svg dgIcon="receipt"></svg>Itens</h3>
              @for (i of o.itens; track $index) {
                <div>
                  <span>{{ i.qty }}× {{ i.nome }}@if (i.obs) {<br /><small class="muted">Obs.: {{ i.obs }}</small>}</span>
                  <span class="num">{{ i.qty * i.preco | currency: 'BRL' }}</span>
                </div>
              }
              <div><span>Taxa de entrega</span><span class="num">{{ taxa | currency: 'BRL' }}</span></div>
              <div class="tot"><span>Total</span><span class="num">{{ o.total | currency: 'BRL' }}</span></div>
            </div>
            <div class="box"><h3><svg dgIcon="pin"></svg>Entrega e pagamento</h3><p>{{ o.rua }} · {{ o.bairro }}</p><p class="muted">{{ payLabel(o) }}</p></div>
            @if (outros().length) {
              <div class="box">
                <h3><svg dgIcon="history"></svg>Pedidos anteriores</h3>
                <div class="olist">
                  @for (x of outros(); track x.id) {
                    <button class="olink" (click)="ver(x)">
                      <span><b>#{{ pad(x.num) }} · {{ dm(x.created) }}</b><span>{{ qtdItens(x.itens) }} itens · {{ x.total | currency: 'BRL' }}</span></span>
                      <span class="chip-st" [class]="chipClass(x.status)">{{ st[x.status] }}</span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class PedidoPage {
  protected readonly store = inject(Store);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  /** id vindo da rota /pedidos/:id */
  readonly id = input<string>();

  protected readonly lista = signal<Pedido[]>([]);
  protected readonly carregado = signal(false);
  protected readonly pad = pad; protected readonly hm = hm; protected readonly dm = dm; protected readonly payLabel = payLabel;
  protected readonly qtdItens = qtdItens; protected readonly chipClass = chipClass; protected readonly st = ST;
  protected readonly track = TRACK; protected readonly taxa = TAXA; protected readonly min = MIN;

  protected readonly atual = computed(() => {
    const l = this.lista(), id = this.id();
    return l.find((x) => x.id === id) ?? l.find((x) => !['entregue', 'cancelado'].includes(x.status)) ?? l[0];
  });
  protected readonly outros = computed(() => this.lista().filter((x) => x.id !== this.atual()?.id));
  protected readonly passos = computed(() => {
    const o = this.atual()!;
    const idx = STEP_IDX[o.status] ?? 0, done = o.status === 'entregue';
    return STEPS.map(([k, label, icon], i) => {
      const isDone = i < idx || done, isNow = i === idx && !done;
      const ts = o.hist[k];
      let sub = isDone || isNow ? (ts ? hm(ts) : '') : 'Aguardando';
      if (k === 'preparo' && o.status === 'pronto') sub = `Pronto às ${hm(o.hist.pronto!)}, aguardando o entregador`;
      return { k, label, sub, icon: isDone ? 'check' : icon, cls: isDone ? 'done' : isNow ? 'now' : 'todo' };
    });
  });

  constructor() {
    let anterior: string | undefined;
    effect(() => {
      // avisa quando o status do pedido acompanhado muda
      const o = this.atual();
      const chave = o ? o.id + o.status : undefined;
      if (anterior && o && chave !== anterior && anterior.startsWith(o.id)) this.store.toast(`Pedido #${pad(o.num)}: ${ST[o.status].toLowerCase()}`);
      anterior = chave;
    });
    this.carregar();
    const t = setInterval(() => this.carregar(), 4000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  private async carregar() {
    const u = this.store.usuario();
    if (!u) return;
    try {
      this.lista.set(await this.api.pedidos.listar({ usuarioId: u.id }));
    } catch { /* tenta de novo no próximo ciclo */ }
    this.carregado.set(true);
  }

  protected ver(x: Pedido) {
    this.router.navigateByUrl('/pedidos/' + x.id);
  }
  protected async simular(o: Pedido) {
    try {
      await this.api.pedidos.avancar(o.id);
      await this.carregar();
    } catch (e) {
      this.store.erro(e);
    }
  }
}
