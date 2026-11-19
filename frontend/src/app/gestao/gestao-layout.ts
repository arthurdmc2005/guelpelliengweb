import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Store } from '../core/store';
import { PedidosStore } from '../core/pedidos.store';
import { COLS } from '../core/format';
import { SVG } from '../shared/svg.components';

@Component({
  selector: 'dg-gestao-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ...SVG],
  template: `
    <div class="adm">
      <aside class="side">
        <span class="brand"><dg-mark /><span class="brand-name">Dark<b>Grill</b><small>Gestão da loja</small></span></span>
        <nav class="snav" aria-label="Gestão">
          @for (n of nav(); track n[0]) {
            <button [routerLink]="n[0]" routerLinkActive #rla="routerLinkActive" [routerLinkActiveOptions]="{ exact: true }" [attr.aria-current]="rla.isActive ? 'page' : null">
              <svg [dgIcon]="n[2]"></svg>{{ n[1] }}
              @if (n[3] !== '') { <span class="cnt">{{ n[3] }}</span> }
            </button>
          }
          <hr />
          <button routerLink="/cozinha"><svg dgIcon="chef"></svg>Tela da cozinha</button>
          <button routerLink="/"><svg dgIcon="monitor"></svg>Ver site do cliente</button>
        </nav>
        <div class="side-foot"><span class="av">CM</span><div>Carla Mendes<span>Gerente · acesso administrativo</span></div></div>
      </aside>
      <main class="amain"><router-outlet /></main>
    </div>
  `,
})
export class GestaoLayout {
  private readonly store = inject(Store);
  private readonly ped = inject(PedidosStore);

  protected readonly nav = computed(() => {
    const ativos = this.ped.pedidos().filter((o) => COLS.some((c) => c[0] === o.status)).length;
    return [
      ['/gestao', 'Pedidos', 'kanban', ativos],
      ['/gestao/produtos', 'Produtos', 'box', this.store.produtos().length],
      ['/gestao/categorias', 'Categorias', 'tag', this.store.categorias().length],
      ['/gestao/historico', 'Histórico de vendas', 'history', ''],
    ] as const;
  });

  constructor() {
    this.store.carregarCatalogo();
    this.ped.manterAtualizado();
  }
}
