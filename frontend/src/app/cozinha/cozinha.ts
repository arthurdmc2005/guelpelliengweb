import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { PedidosStore } from '../core/pedidos.store';
import { hm, mins, pad } from '../core/format';
import type { Pedido } from '../core/models';
import { SVG } from '../shared/svg.components';

/** Tela da cozinha (RF06 · RNF02): fila → em preparo → pronto. */
@Component({
  selector: 'dg-cozinha',
  imports: [RouterLink, NgTemplateOutlet, ...SVG],
  template: `
    <div class="k-head">
      <div>
        <span class="brand"><dg-mark /><span class="brand-name">Cozinha</span></span>
        <p>Pedidos confirmados pelo atendimento, do mais antigo para o mais novo.</p>
      </div>
      <div class="k-meta">
        <div><span>Agora</span><b>{{ agora() }}</b></div>
        <div><span>Na fila</span><b>{{ fila().length }}</b></div>
        <div><span>Em preparo</span><b>{{ prep().length }}</b></div>
      </div>
    </div>
    <div class="k-board">
      <section class="k-col">
        <h2>Na fila <span class="cnt">{{ fila().length }}</span></h2>
        @for (o of fila(); track o.id) {
          <ng-container *ngTemplateOutlet="card; context: { $implicit: o, cooking: false }" />
        } @empty {
          <p class="k-empty">Nenhum pedido na fila. Confirme pedidos em <a routerLink="/gestao">Gestão</a> para eles aparecerem aqui.</p>
        }
      </section>
      <section class="k-col">
        <h2>Em preparo <span class="cnt">{{ prep().length }}</span></h2>
        @for (o of prep(); track o.id) {
          <ng-container *ngTemplateOutlet="card; context: { $implicit: o, cooking: true }" />
        } @empty {
          <p class="k-empty">Nada na chapa agora.</p>
        }
      </section>
      <section class="k-ready">
        <h2>Prontos</h2>
        @if (prontos().length) {
          <ul>
            @for (o of prontos(); track o.id) { <li><span>#{{ pad(o.num) }}</span><span>aguardando entregador</span></li> }
          </ul>
        } @else {
          <p class="muted">Nenhum pedido aguardando.</p>
        }
      </section>
    </div>

    <ng-template #card let-o let-cooking="cooking">
      @let m = espera(o);
      <article class="kcard" [class.cooking]="cooking">
        <header>
          <span class="knum">#{{ pad(o.num) }}</span>
          <span class="ktime" [class.late]="m >= 20" [class.warn]="m >= 12 && m < 20">{{ m }} min</span>
        </header>
        <p class="kcust">{{ o.cliente }} · confirmado às {{ hm(o.hist.confirmado || o.created) }}</p>
        <ul class="kitems">
          @for (i of o.itens; track $index) { <li><b>{{ i.qty }}×</b>{{ i.nome }}</li> }
        </ul>
        @for (i of o.itens; track $index) {
          @if (i.obs) { <p class="kobs">{{ i.nome }}: {{ i.obs }}</p> }
        }
        <button class="kbtn" [class.ok]="cooking" (click)="ped.avancar(o)">{{ cooking ? 'Pedido pronto' : 'Iniciar preparo' }}</button>
      </article>
    </ng-template>
  `,
})
export class Cozinha {
  protected readonly ped = inject(PedidosStore);
  protected readonly pad = pad; protected readonly hm = hm;

  private readonly ordenar = (st: string) => computed(() => this.ped.pedidos().filter((o) => o.status === st).sort((a, b) => a.created - b.created));
  protected readonly fila = this.ordenar('confirmado');
  protected readonly prep = this.ordenar('preparo');
  protected readonly prontos = this.ordenar('pronto');
  /** muda junto com o polling (a cada 4 s) */
  protected readonly agora = computed(() => (this.ped.pedidos(), hm(Date.now())));

  protected espera = (o: Pedido) => mins(o.hist.confirmado || o.created);

  constructor() {
    this.ped.manterAtualizado();
  }
}
