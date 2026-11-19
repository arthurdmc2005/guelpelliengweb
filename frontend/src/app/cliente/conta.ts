import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { chipClass, dm, pad, qtdItens, ST } from '../core/format';
import type { Endereco, Pedido } from '../core/models';
import { SVG } from '../shared/svg.components';
import { Band, Empty } from './ui';
import { EnderecoForm } from './endereco-form';

/** RF01 — minha conta: CRUD de endereços, edição/exclusão dos dados do usuário e lista de pedidos. */
@Component({
  selector: 'dg-conta',
  imports: [CurrencyPipe, FormsModule, Band, Empty, EnderecoForm, ...SVG],
  template: `
    @if (!store.usuario()) {
      <dg-band titulo="Minha conta" />
      <div class="wrap page"><dg-empty art="burger-bacon" titulo="Você não entrou" texto="Entre para gerenciar seus dados e endereços." botao="Entrar ou criar conta" destino="/login" /></div>
    } @else {
      @let u = store.usuario()!;
      <dg-band titulo="Minha conta"><p class="band-sub">{{ u.nome }} · {{ u.email }}</p></dg-band>
      <div class="wrap page">
        <div class="two">
          <div class="col-stack">
            <div class="box">
              <h3><svg dgIcon="pin"></svg>Endereços de entrega</h3>
              @for (a of store.enderecos(); track a.id) {
                @if (editando() === a.id) {
                  <dg-endereco-form [endereco]="a" (salvo)="editando.set(null)" (cancelado)="editando.set(null)" />
                } @else {
                  <div class="addr" [class.main]="a.principal">
                    <b>{{ a.apelido }}@if (a.principal) {<span class="tag">Principal</span>}</b>
                    <span>{{ a.rua }} · {{ a.bairro }}</span>
                    @if (a.comp) { <span class="muted">{{ a.comp }}</span> }
                    <div class="addr-actions">
                      @if (!a.principal) { <button class="link" (click)="principal(a)">Tornar principal</button> }
                      <button class="link" (click)="editando.set(a.id)">Editar</button>
                      <button class="link" (click)="removerEnd(a)" style="color: var(--bad)">Remover</button>
                    </div>
                  </div>
                }
              } @empty {
                <p class="muted">Nenhum endereço salvo.</p>
              }
              @if (novoEnd()) {
                <dg-endereco-form (salvo)="novoEnd.set(false)" (cancelado)="novoEnd.set(false)" />
              } @else {
                <button class="link" (click)="novoEnd.set(true)">+ Adicionar endereço</button>
              }
            </div>
            <div class="box">
              <h3><svg dgIcon="receipt"></svg>Meus pedidos</h3>
              @if (pedidos().length) {
                <div class="olist">
                  @for (x of pedidos(); track x.id) {
                    <button class="olink" (click)="router.navigateByUrl('/pedidos/' + x.id)">
                      <span><b>#{{ pad(x.num) }} · {{ dm(x.created) }}</b><span>{{ qtdItens(x.itens) }} itens · {{ x.total | currency: 'BRL' }}</span></span>
                      <span class="chip-st" [class]="chipClass(x.status)">{{ st[x.status] }}</span>
                    </button>
                  }
                </div>
              } @else {
                <p class="muted">Você ainda não fez pedidos.</p>
              }
            </div>
          </div>
          <div class="col-stack aside-sticky">
            <div class="box">
              <h3><svg dgIcon="user"></svg>Meus dados</h3>
              @if (editandoDados()) {
                <div class="field"><label for="md-nome">Nome</label><input class="inp" id="md-nome" [(ngModel)]="dados.nome" />@if (err()['nome']) {<span class="err">{{ err()['nome'] }}</span>}</div>
                <div class="field"><label for="md-email">E-mail</label><input class="inp" id="md-email" type="email" [(ngModel)]="dados.email" />@if (err()['email']) {<span class="err">{{ err()['email'] }}</span>}</div>
                <div class="field"><label for="md-tel">Celular</label><input class="inp" id="md-tel" type="tel" [(ngModel)]="dados.tel" /></div>
                <div class="row" style="justify-content: flex-end">
                  <button class="btn-line" (click)="editandoDados.set(false)">Cancelar</button>
                  <button class="btn-line btn-dark" (click)="salvarDados()">Salvar</button>
                </div>
              } @else {
                <div class="sum">
                  <div><span class="muted">Nome</span><span>{{ u.nome }}</span></div>
                  <div><span class="muted">E-mail</span><span>{{ u.email }}</span></div>
                  <div><span class="muted">Celular</span><span>{{ u.tel || 'Não informado' }}</span></div>
                </div>
                <button class="link" (click)="editarDados()">Editar meus dados</button>
              }
            </div>
            <button class="btn-line btn-danger" (click)="sair()">Sair da conta</button>
            <button class="link" (click)="excluirConta()" style="color: var(--bad); justify-self: center">Excluir minha conta</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class Conta {
  protected readonly store = inject(Store);
  protected readonly router = inject(Router);
  private readonly api = inject(Api);
  protected readonly pad = pad; protected readonly dm = dm; protected readonly qtdItens = qtdItens;
  protected readonly chipClass = chipClass; protected readonly st = ST;

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly novoEnd = signal(false);
  protected readonly editando = signal<string | null>(null);
  protected readonly editandoDados = signal(false);
  protected readonly err = signal<Record<string, string>>({});
  protected dados = { nome: '', email: '', tel: '' };

  constructor() {
    const u = this.store.usuario();
    if (u) this.api.pedidos.listar({ usuarioId: u.id }).then((l) => this.pedidos.set(l)).catch((e) => this.store.erro(e));
  }

  protected async principal(a: Endereco) {
    try {
      await this.api.enderecos.atualizar(a.usuarioId, a.id, { principal: true });
      await this.store.recarregarEnderecos();
    } catch (e) { this.store.erro(e); }
  }
  protected async removerEnd(a: Endereco) {
    try {
      await this.api.enderecos.remover(a.usuarioId, a.id);
      await this.store.recarregarEnderecos();
      this.store.toast('Endereço removido');
    } catch (e) { this.store.erro(e); }
  }

  protected editarDados() {
    const u = this.store.usuario()!;
    this.dados = { nome: u.nome, email: u.email, tel: u.tel };
    this.err.set({});
    this.editandoDados.set(true);
  }
  protected async salvarDados() {
    try {
      const u = await this.api.usuarios.atualizar(this.store.usuario()!.id, this.dados);
      this.store.usuario.set(u);
      this.editandoDados.set(false);
      this.store.toast('Dados atualizados');
    } catch (e) { this.err.set(this.store.erro(e)); }
  }

  protected sair() {
    this.store.sair();
    this.router.navigateByUrl('/');
    this.store.toast('Você saiu da conta');
  }
  protected async excluirConta() {
    if (!confirm('Excluir sua conta e seus endereços? Esta ação não pode ser desfeita.')) return;
    try {
      await this.api.usuarios.remover(this.store.usuario()!.id);
      this.store.sair();
      this.router.navigateByUrl('/');
      this.store.toast('Conta excluída');
    } catch (e) { this.store.erro(e); }
  }
}
