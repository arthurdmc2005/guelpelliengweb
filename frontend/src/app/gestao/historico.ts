import { Component, computed, effect, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { chipClass, dm, hm, pad, PAYS, ST } from '../core/format';
import type { HistoricoVendas, Pedido } from '../core/models';
import { SVG } from '../shared/svg.components';

/** RF09 — histórico de vendas (pedidos entregues e cancelados). */
@Component({
  selector: 'dg-historico',
  imports: [CurrencyPipe, FormsModule, ...SVG],
  template: `
    <div class="aheader"><div><h1>Histórico de vendas</h1><p>Pedidos finalizados e cancelados.</p></div></div>
    <div class="stats">
      <div class="stat"><span>Pedidos entregues</span><b>{{ resumo().entregues }}</b></div>
      <div class="stat"><span>Cancelados</span><b>{{ resumo().cancelados }}</b></div>
      <div class="stat hot"><span>Faturamento</span><b>{{ resumo().faturamento | currency: 'BRL' }}</b></div>
      <div class="stat"><span>Ticket médio</span><b>{{ resumo().ticketMedio | currency: 'BRL' }}</b></div>
    </div>
    @if (dados()?.maisVendidos?.length) {
      <h3 class="cd-end">Mais vendidos no período</h3>
      <ol class="top5">
        @for (m of dados()!.maisVendidos; track m.produto) {
          <li><span class="art"><svg [dgArt]="m.art"></svg></span><span>{{ m.produto }} <small class="muted">· {{ m.categoria }}</small></span><b class="num">{{ m.unidades }} un · {{ m.receita | currency: 'BRL' }}</b></li>
        }
      </ol>
    }
    <div class="toolbar">
      <div class="chips" role="group" aria-label="Situação">
        @for (c of chips; track c[0]) {
          <button class="cat" (click)="hf.set(c[0])" [attr.aria-pressed]="hf() === c[0]">{{ c[1] }}</button>
        }
      </div>
      <label class="search"><span class="sr">Buscar</span><svg dgIcon="search"></svg><input class="inp" [ngModel]="hq()" (ngModelChange)="hq.set($event)" placeholder="Nº do pedido ou cliente" /></label>
      <label><span class="sr">Período</span>
        <select class="inp" [ngModel]="hp()" (ngModelChange)="hp.set($event)">
          <option value="hoje">Hoje</option><option value="7">Últimos 7 dias</option><option value="todos">Todo o período</option>
        </select>
      </label>
    </div>
    <div class="tbl-wrap">
      <table>
        <thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th>Itens</th><th>Pagamento</th><th class="r">Total</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          @for (x of lista(); track x.o.id) {
            <tr>
              <td><b class="num">#{{ pad(x.o.num) }}</b></td>
              <td class="num">{{ dm(x.t) }} {{ hm(x.t) }}</td>
              <td>{{ x.o.cliente }}<br /><small class="muted">{{ x.o.bairro }}</small></td>
              <td style="max-width: 260px">{{ itens(x.o) }}</td>
              <td>{{ pays[x.o.pay][0] }}</td>
              <td class="r">{{ x.o.total | currency: 'BRL' }}</td>
              <td><span class="chip-st" [class]="chipClass(x.o.status)">{{ st[x.o.status] }}</span></td>
              <td class="r"><button class="b-sm b-danger" (click)="excluir(x.o)" [attr.aria-label]="'Excluir pedido ' + pad(x.o.num)"><svg dgIcon="trash" style="width: 15px; height: 15px"></svg></button></td>
            </tr>
          } @empty {
            <tr><td colspan="8" style="text-align: center; padding: 30px; color: var(--char-3)">Nenhum pedido encontrado com esses filtros.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Historico {
  private readonly api = inject(Api);
  private readonly store = inject(Store);
  protected readonly pad = pad; protected readonly dm = dm; protected readonly hm = hm;
  protected readonly chipClass = chipClass; protected readonly st = ST; protected readonly pays = PAYS;
  protected readonly chips = [['todos', 'Todos'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados']] as const;
  protected readonly hf = signal<string>('todos');
  protected readonly hq = signal('');
  protected readonly hp = signal<'hoje' | '7' | 'todos'>('7');

  /** Resposta de GET /api/pedidos/historico (resumo, pedidos e mais vendidos vêm prontos do banco). */
  protected readonly dados = signal<HistoricoVendas | null>(null);
  protected readonly resumo = computed(() => this.dados()?.resumo ?? { entregues: 0, cancelados: 0, faturamento: 0, ticketMedio: 0 });

  constructor() {
    // recarrega do banco sempre que o período muda
    effect(() => void this.carregar(this.hp()));
  }

  private async carregar(periodo: 'hoje' | '7' | 'todos') {
    try {
      this.dados.set(await this.api.pedidos.historico(periodo));
    } catch (e) {
      this.store.erro(e);
    }
  }

  /** Situação e busca filtram a lista já carregada, sem ir ao banco de novo. */
  protected readonly lista = computed(() => {
    const q = this.hq().trim().toLowerCase();
    return (this.dados()?.pedidos ?? [])
      .map((o) => ({ o, t: (o.hist.entregue ?? o.hist.cancelado ?? o.created) as number }))
      .filter((x) => this.hf() === 'todos' || x.o.status === this.hf())
      .filter((x) => !q || x.o.cliente.toLowerCase().includes(q) || pad(x.o.num).includes(q.replace('#', '')))
      .sort((a, b) => b.t - a.t);
  });
  protected itens = (o: Pedido) => o.itens.map((i) => `${i.qty}× ${i.nome}`).join(', ');
  protected async excluir(o: Pedido) {
    if (!confirm(`Excluir o pedido #${pad(o.num)} do histórico?`)) return;
    try {
      await this.api.pedidos.remover(o.id);
      this.store.toast(`Pedido #${pad(o.num)} excluído`);
      await this.carregar(this.hp());
    } catch (e) {
      this.store.erro(e);
    }
  }
}
