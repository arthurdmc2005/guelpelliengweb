import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import type { Produto } from '../core/models';
import { PRESETS } from '../shared/svg';
import { SVG } from '../shared/svg.components';

interface FormProduto { nome: string; cat: string; preco: string; desc: string; art: string; ativo: boolean }

/** RF07 — CRUD de produtos (GET/POST/PATCH/DELETE /api/produtos). */
@Component({
  selector: 'dg-produtos',
  imports: [CurrencyPipe, FormsModule, ...SVG],
  template: `
    <div class="aheader">
      <div><h1>Produtos</h1><p>Cadastre, edite e inative itens sem estoque. As mudanças aparecem na hora no app do cliente.</p></div>
      <button class="btn-adm" (click)="novo()"><svg dgIcon="plus"></svg> Novo produto</button>
    </div>
    <div class="toolbar">
      <label class="search"><span class="sr">Buscar produto</span><svg dgIcon="search"></svg><input class="inp" [ngModel]="q()" (ngModelChange)="q.set($event)" placeholder="Buscar por nome" /></label>
      <label><span class="sr">Categoria</span>
        <select class="inp" [ngModel]="cat()" (ngModelChange)="cat.set($event)">
          <option value="todas">Todas as categorias</option>
          @for (c of store.categorias(); track c.id) { <option [value]="c.id">{{ c.nome }}</option> }
        </select>
      </label>
      <label><span class="sr">Disponibilidade</span>
        <select class="inp" [ngModel]="st()" (ngModelChange)="st.set($event)">
          <option value="todos">Todos</option><option value="ativos">Disponíveis</option><option value="inativos">Sem estoque</option>
        </select>
      </label>
    </div>
    <div class="tbl-wrap">
      <table>
        <thead><tr><th>Produto</th><th>Categoria</th><th class="r">Preço</th><th>Disponível</th><th></th></tr></thead>
        <tbody>
          @for (p of lista(); track p.id) {
            <tr [class.off]="!p.ativo">
              <td><div class="tprod"><span class="art"><svg [dgArt]="p.art"></svg></span><div><b>{{ p.nome }}</b><span>{{ p.desc }}</span></div></div></td>
              <td>{{ store.categoria(p.cat)?.nome || '—' }}</td>
              <td class="r">{{ p.preco | currency: 'BRL' }}</td>
              <td><button class="switch" role="switch" [attr.aria-checked]="p.ativo" (click)="alternar(p)"><i></i>{{ p.ativo ? 'Disponível' : 'Sem estoque' }}</button></td>
              <td class="r" style="white-space: nowrap">
                <button class="b-sm" (click)="editar(p)"><svg dgIcon="edit" style="width: 15px; height: 15px; vertical-align: -3px"></svg> Editar</button>
                <button class="b-sm b-danger" (click)="excluir(p)" [attr.aria-label]="'Excluir ' + p.nome" style="margin-left: 6px"><svg dgIcon="trash" style="width: 15px; height: 15px; vertical-align: -3px"></svg></button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="5" style="text-align: center; padding: 30px; color: var(--char-3)">Nenhum produto encontrado com esses filtros.</td></tr>
          }
        </tbody>
      </table>
    </div>

    @if (modal(); as m) {
      <div class="modal-bd anim" (click)="fechar()" (document:keydown.escape)="fechar()">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-title" (click)="$event.stopPropagation()">
          <header>
            <div class="row"><h2 id="m-title">{{ m.id ? 'Editar produto' : 'Novo produto' }}</h2><button class="iconbtn" (click)="fechar()" aria-label="Fechar"><svg dgIcon="x"></svg></button></div>
            <div class="flames"></div>
          </header>
          <form (ngSubmit)="salvar()" novalidate>
            <div class="preview">
              <span class="art"><svg [dgArt]="f.art"></svg></span>
              <div class="field" style="flex: 1">
                <label for="pf-art">Ilustração</label>
                <select class="inp" id="pf-art" name="art" [(ngModel)]="f.art">
                  @for (a of presets; track a[0]) { <option [value]="a[0]">{{ a[1] }}</option> }
                </select>
              </div>
            </div>
            <div class="field">
              <label for="pf-nome">Nome</label>
              <input class="inp" id="pf-nome" name="nome" [(ngModel)]="f.nome" [attr.aria-invalid]="err()['nome'] ? true : null" />
              @if (err()['nome']) { <span class="err">{{ err()['nome'] }}</span> }
            </div>
            <div class="grid2">
              <div class="field">
                <label for="pf-cat">Categoria</label>
                <select class="inp" id="pf-cat" name="cat" [(ngModel)]="f.cat">
                  @for (c of store.categorias(); track c.id) { <option [value]="c.id">{{ c.nome }}</option> }
                </select>
                @if (err()['cat']) { <span class="err">{{ err()['cat'] }}</span> }
              </div>
              <div class="field">
                <label for="pf-preco">Preço (R$)</label>
                <input class="inp" id="pf-preco" name="preco" inputmode="decimal" [(ngModel)]="f.preco" [attr.aria-invalid]="err()['preco'] ? true : null" />
                @if (err()['preco']) { <span class="err">{{ err()['preco'] }}</span> }
              </div>
            </div>
            <div class="field"><label for="pf-desc">Descrição</label><textarea class="inp" id="pf-desc" name="desc" maxlength="160" [(ngModel)]="f.desc"></textarea></div>
            <label class="opt" style="grid-template-columns: auto 1fr">
              <input type="checkbox" name="ativo" [(ngModel)]="f.ativo" />
              <span><b>Disponível para venda</b><span>Desmarque quando o item estiver sem estoque</span></span>
            </label>
            <div class="mfoot">
              <button type="button" class="btn-line" (click)="fechar()">Cancelar</button>
              <button type="submit" class="btn-adm"><svg dgIcon="check"></svg> Salvar produto</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class Produtos {
  protected readonly store = inject(Store);
  private readonly api = inject(Api);
  protected readonly presets = Object.entries(PRESETS).map(([k, v]) => [k, v.n] as const);

  protected readonly q = signal('');
  protected readonly cat = signal('todas');
  protected readonly st = signal('todos');
  protected readonly modal = signal<{ id: string | null } | null>(null);
  protected readonly err = signal<Record<string, string>>({});
  protected f: FormProduto = this.vazio();

  protected readonly lista = computed(() => {
    const q = this.q().trim().toLowerCase(), cat = this.cat(), st = this.st();
    return this.store.produtos().filter(
      (p) => (cat === 'todas' || p.cat === cat) && (st === 'todos' || (st === 'ativos' ? p.ativo : !p.ativo)) && (!q || p.nome.toLowerCase().includes(q)),
    );
  });

  private vazio(): FormProduto {
    return { nome: '', cat: this.store.categorias()[0]?.id ?? '', preco: '', desc: '', art: 'burger-classico', ativo: true };
  }

  protected novo() {
    this.f = this.vazio();
    this.err.set({});
    this.modal.set({ id: null });
    setTimeout(() => document.getElementById('pf-nome')?.focus());
  }
  protected editar(p: Produto) {
    this.f = { nome: p.nome, cat: p.cat, preco: p.preco.toFixed(2).replace('.', ','), desc: p.desc, art: p.art, ativo: p.ativo };
    this.err.set({});
    this.modal.set({ id: p.id });
  }
  protected fechar() {
    this.modal.set(null);
  }

  protected async salvar() {
    const m = this.modal();
    if (!m) return;
    try {
      // o backend aceita "29,90" e valida nome/preço/categoria
      if (m.id) await this.api.produtos.atualizar(m.id, { ...this.f });
      else await this.api.produtos.criar({ ...this.f });
      await this.store.carregarCatalogo();
      this.modal.set(null);
      this.store.toast(m.id ? 'Produto atualizado' : 'Produto cadastrado');
    } catch (e) {
      this.err.set(this.store.erro(e));
    }
  }

  protected async alternar(p: Produto) {
    try {
      await this.api.produtos.atualizar(p.id, { ativo: !p.ativo });
      await this.store.carregarCatalogo();
      this.store.toast(!p.ativo ? `${p.nome} disponível de novo` : `${p.nome} marcado sem estoque`);
    } catch (e) { this.store.erro(e); }
  }

  protected async excluir(p: Produto) {
    if (!confirm(`Excluir o produto "${p.nome}"?`)) return;
    try {
      await this.api.produtos.remover(p.id);
      await this.store.carregarCatalogo();
      this.store.toast('Produto excluído');
    } catch (e) { this.store.erro(e); }
  }
}
