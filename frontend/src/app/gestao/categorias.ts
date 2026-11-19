import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import type { Categoria } from '../core/models';
import { SVG } from '../shared/svg.components';

/** RF08 — CRUD de categorias (+ ordem do cardápio e visibilidade). */
@Component({
  selector: 'dg-categorias',
  imports: [FormsModule, ...SVG],
  template: `
    <div class="aheader"><div><h1>Categorias</h1><p>Organize o cardápio. A ordem aqui é a ordem em que as seções aparecem no app.</p></div></div>
    <form class="cat-add" (ngSubmit)="adicionar()" novalidate>
      <label class="sr" for="cat-new">Nome da nova categoria</label>
      <input class="inp" id="cat-new" name="nova" [(ngModel)]="nova" placeholder="Nome da nova categoria, ex.: Porções" [attr.aria-invalid]="err() ? true : null" />
      <button class="btn-adm" type="submit"><svg dgIcon="plus"></svg> Adicionar</button>
      @if (err()) { <span class="err">{{ err() }}</span> }
    </form>
    <div class="cat-list">
      @for (c of store.categorias(); track c.id; let i = $index, ultimo = $last) {
        <div class="cat-row" [class.off]="!c.ativo">
          <div class="ord">
            <button (click)="mover(c, -1)" [attr.aria-label]="'Subir ' + c.nome" [disabled]="i === 0"><svg dgIcon="up"></svg></button>
            <button (click)="mover(c, 1)" [attr.aria-label]="'Descer ' + c.nome" [disabled]="ultimo"><svg dgIcon="down"></svg></button>
          </div>
          @if (editando() === c.id) {
            <div class="cat-name">
              <input class="inp" [(ngModel)]="nomeEdit" aria-label="Novo nome" (keydown.enter)="renomear(c)" (keydown.escape)="editando.set(null)" />
              <button class="b-sm b-fire" (click)="renomear(c)">Salvar</button>
            </div>
          } @else {
            <div><b>{{ c.nome }}</b><span>{{ c.totalProdutos }} {{ c.totalProdutos === 1 ? 'produto' : 'produtos' }}{{ c.ativo ? '' : ' · oculta no app' }}</span></div>
          }
          <button class="switch" role="switch" [attr.aria-checked]="c.ativo" (click)="alternar(c)"><i></i>{{ c.ativo ? 'Visível' : 'Oculta' }}</button>
          @if (editando() === c.id) {
            <span></span>
          } @else {
            <div style="display: flex; gap: 6px">
              <button class="b-sm" (click)="editar(c)">Renomear</button>
              <button class="b-sm b-danger" (click)="excluir(c)" [attr.aria-label]="'Excluir ' + c.nome"><svg dgIcon="trash" style="width: 15px; height: 15px; vertical-align: -3px"></svg></button>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class Categorias {
  protected readonly store = inject(Store);
  private readonly api = inject(Api);
  protected readonly editando = signal<string | null>(null);
  protected readonly err = signal('');
  protected nova = '';
  protected nomeEdit = '';

  private async exec(fn: () => Promise<unknown>, msg?: string) {
    try {
      await fn();
      await this.store.carregarCatalogo();
      if (msg) this.store.toast(msg);
      return true;
    } catch (e) {
      this.store.erro(e);
      return false;
    }
  }

  protected async adicionar() {
    const v = this.nova.trim();
    if (v.length < 3) return this.err.set('Use pelo menos 3 letras.');
    this.err.set('');
    if (await this.exec(() => this.api.categorias.criar({ nome: v }), 'Categoria criada')) this.nova = '';
  }
  protected editar(c: Categoria) {
    this.nomeEdit = c.nome;
    this.editando.set(c.id);
  }
  protected async renomear(c: Categoria) {
    const v = this.nomeEdit.trim();
    if (v.length < 3) return this.store.toast('Use pelo menos 3 letras.');
    if (await this.exec(() => this.api.categorias.atualizar(c.id, { nome: v }), 'Categoria renomeada')) this.editando.set(null);
  }
  protected mover(c: Categoria, d: -1 | 1) {
    this.exec(() => this.api.categorias.mover(c.id, d));
  }
  protected alternar(c: Categoria) {
    this.exec(() => this.api.categorias.atualizar(c.id, { ativo: !c.ativo }), !c.ativo ? `${c.nome} visível no app` : `${c.nome} oculta no app`);
  }
  protected excluir(c: Categoria) {
    if (!confirm(`Excluir a categoria "${c.nome}"?`)) return;
    this.exec(() => this.api.categorias.remover(c.id), 'Categoria excluída');
  }
}
