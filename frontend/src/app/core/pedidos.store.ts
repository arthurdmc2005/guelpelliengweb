import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Api } from './api.service';
import { Store } from './store';
import { pad, ST } from './format';
import type { Pedido, StatusPedido } from './models';

/** Pedidos usados pela Gestão e pela Cozinha (consulta o backend periodicamente). */
@Injectable({ providedIn: 'root' })
export class PedidosStore {
  private readonly api = inject(Api);
  private readonly store = inject(Store);
  readonly pedidos = signal<Pedido[]>([]);

  async carregar() {
    try {
      this.pedidos.set(await this.api.pedidos.listar());
    } catch (e) {
      // silencioso no polling; só mostra se ainda não tem nada
      if (!this.pedidos().length) this.store.erro(e);
    }
  }

  /** Recarrega a cada `ms` enquanto o componente que chamou existir. */
  manterAtualizado(ms = 4000) {
    this.carregar();
    const t = setInterval(() => this.carregar(), ms);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  async avancar(o: Pedido) {
    try {
      const n = await this.api.pedidos.avancar(o.id);
      await this.carregar();
      this.store.toast(`#${pad(o.num)} → ${ST[n.status]}`);
    } catch (e) {
      this.store.erro(e);
    }
  }

  async mudarStatus(o: Pedido, status: StatusPedido) {
    try {
      await this.api.pedidos.atualizar(o.id, { status });
      await this.carregar();
      this.store.toast(status === 'cancelado' ? `Pedido #${pad(o.num)} cancelado` : `#${pad(o.num)} → ${ST[status]}`);
    } catch (e) {
      this.store.erro(e);
    }
  }

  async remover(o: Pedido) {
    try {
      await this.api.pedidos.remover(o.id);
      await this.carregar();
      this.store.toast(`Pedido #${pad(o.num)} excluído`);
    } catch (e) {
      this.store.erro(e);
    }
  }
}
