import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { PedidosStore } from '../core/pedidos.store';
import { ago, COLS, MIN, NEXT, pad, payLabel, sameDay } from '../core/format';
import type { Pedido, StatusPedido } from '../core/models';
import { SVG } from '../shared/svg.components';

/** RF06 — painel Kanban: arrastar entre colunas ou usar os botões (PATCH /api/pedidos/:id). */
@Component({
  selector: 'dg-kanban',
  imports: [CurrencyPipe, ...SVG],
  template: `
    <div class="aheader">
      <div><h1>Pedidos de hoje</h1><p>{{ hoje }}</p></div>
      <span class="board-hint"><svg dgIcon="info"></svg> Arraste os cartões entre as colunas ou use os botões</span>
    </div>
    <div class="stats">
      <div class="stat hot"><span>Novos aguardando</span><b>{{ stats().novos }}</b></div>
      <div class="stat"><span>Em andamento</span><b>{{ stats().andamento }}</b></div>
      <div class="stat"><span>Entregues hoje</span><b>{{ stats().entregues }}</b></div>
      <div class="stat"><span>Faturamento hoje</span><b>{{ stats().fat | currency: 'BRL' }}</b></div>
    </div>
    <div class="board">
      @for (col of colunas(); track col.st) {
        <section class="kcol" [class.over]="sobre() === col.st" [attr.aria-label]="col.nome"
          (dragover)="$event.preventDefault(); sobre.set(col.st)" (dragleave)="sair($event, col.st)" (drop)="soltar($event, col.st)">
          <h2><span class="dot" [style.background]="col.cor"></span>{{ col.nome }}<span class="cnt">{{ col.os.length }}</span></h2>
          <p>{{ col.sub }}</p>
          @for (o of col.os; track o.id) {
            <article class="ocard" [class.fresh]="fresco(o)" [class.dragging]="arrastando() === o.id" draggable="true"
              (dragstart)="iniciar($event, o)" (dragend)="arrastando.set(null)">
              <header><b>#{{ pad(o.num) }}</b><span class="ago" title="Tempo desde o pedido">{{ ago(o.created) }}</span></header>
              <p class="cust">{{ o.cliente }} · {{ o.bairro }}</p>
              <ul class="oitems">
                @for (i of o.itens; track $index) { <li><b>{{ i.qty }}×</b>{{ i.nome }}</li> }
              </ul>
              @if (obs(o); as ob) { <p class="oobs">Obs.: {{ ob }}</p> }
              <div class="ofoot"><span class="pay">{{ payLabel(o) }}</span><b>{{ o.total | currency: 'BRL' }}</b></div>
              @if (cancelar() === o.id) {
                <div class="confirm">
                  Cancelar o pedido #{{ pad(o.num) }}?
                  <div>
                    <button class="b-sm b-danger" (click)="cancelar.set(null); ped.mudarStatus(o, 'cancelado')">Sim, cancelar</button>
                    <button class="b-sm" (click)="cancelar.set(null)">Voltar</button>
                  </div>
                </div>
              } @else {
                <div class="oact">
                  @if (next[o.status]; as nx) {
                    <button class="b-sm" [class.b-ok]="o.status === 'entrega'" [class.b-fire]="o.status !== 'entrega'" (click)="ped.avancar(o)">{{ nx[1] }}</button>
                  }
                  @if (o.status !== 'entrega') {
                    <button class="olink-cancel" (click)="cancelar.set(o.id)">{{ o.status === 'novo' ? 'Recusar pedido' : 'Cancelar pedido' }}</button>
                  }
                </div>
              }
            </article>
          } @empty {
            <div class="kempty">Nenhum pedido</div>
          }
        </section>
      }
    </div>
  `,
})
export class Kanban {
  protected readonly ped = inject(PedidosStore);
  protected readonly pad = pad; protected readonly ago = ago; protected readonly payLabel = payLabel; protected readonly next = NEXT;
  protected readonly hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
  protected readonly cancelar = signal<string | null>(null);
  protected readonly arrastando = signal<string | null>(null);
  protected readonly sobre = signal<StatusPedido | null>(null);

  protected readonly colunas = computed(() =>
    COLS.map(([st, nome, sub, cor]) => ({
      st, nome, sub, cor, os: this.ped.pedidos().filter((o) => o.status === st).sort((a, b) => a.created - b.created),
    })),
  );
  protected readonly stats = computed(() => {
    const ps = this.ped.pedidos(), hoje = ps.filter((o) => sameDay(o.created, Date.now()));
    return {
      novos: ps.filter((o) => o.status === 'novo').length,
      andamento: ps.filter((o) => ['confirmado', 'preparo', 'pronto', 'entrega'].includes(o.status)).length,
      entregues: hoje.filter((o) => o.status === 'entregue').length,
      fat: hoje.filter((o) => o.status !== 'cancelado').reduce((s, o) => s + o.total, 0),
    };
  });

  /** Pedido novo há menos de 3 min pisca no quadro. */
  protected fresco = (o: Pedido) => o.status === 'novo' && Date.now() - o.created < 3 * MIN;
  protected obs = (o: Pedido) => o.itens.filter((i) => i.obs).map((i) => i.obs).join(' · ');

  protected iniciar(e: DragEvent, o: Pedido) {
    e.dataTransfer?.setData('text/plain', o.id);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
    this.arrastando.set(o.id);
  }
  protected sair(e: DragEvent, st: StatusPedido) {
    const alvo = e.currentTarget as HTMLElement;
    if (!alvo.contains(e.relatedTarget as Node) && this.sobre() === st) this.sobre.set(null);
  }
  protected soltar(e: DragEvent, st: StatusPedido) {
    e.preventDefault();
    this.sobre.set(null);
    const o = this.ped.pedidos().find((x) => x.id === e.dataTransfer?.getData('text/plain'));
    if (o && o.status !== st) this.ped.mudarStatus(o, st);
  }
}
