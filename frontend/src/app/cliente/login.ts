import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { first } from '../core/format';
import type { Usuario } from '../core/models';
import { SVG } from '../shared/svg.components';
import { Band } from './ui';

const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || '').trim());

/** RF01 — entrar (POST /api/auth/login) e criar conta (POST /api/auth/cadastro). */
@Component({
  selector: 'dg-login',
  imports: [FormsModule, Band, ...SVG],
  template: `
    <dg-band [titulo]="aba() === 'entrar' ? 'Entrar' : 'Criar conta'" [voltar]="store.pendente ? '/carrinho' : ''">
      <p class="band-sub">Acesse para pedir e acompanhar suas entregas</p>
    </dg-band>
    <div class="wrap page">
      <div class="narrow">
        @if (store.pendente) { <p class="banner">Entre ou crie sua conta para finalizar o pedido.</p> }
        <div class="tabs" role="tablist">
          <button role="tab" [attr.aria-selected]="aba() === 'entrar'" (click)="trocar('entrar')">Entrar</button>
          <button role="tab" [attr.aria-selected]="aba() === 'criar'" (click)="trocar('criar')">Criar conta</button>
        </div>
        @if (aba() === 'entrar') {
          <form class="box" (ngSubmit)="entrar()" novalidate>
            <div class="field">
              <label for="lg-email">E-mail</label>
              <input class="inp" id="lg-email" name="email" type="email" autocomplete="email" [(ngModel)]="lg.email" placeholder="voce@email.com" [attr.aria-invalid]="err()['email'] ? true : null" />
              @if (err()['email']) { <span class="err">{{ err()['email'] }}</span> }
            </div>
            <div class="field">
              <label for="lg-senha">Senha</label>
              <input class="inp" id="lg-senha" name="senha" type="password" autocomplete="current-password" [(ngModel)]="lg.senha" placeholder="Sua senha" [attr.aria-invalid]="err()['senha'] ? true : null" />
              @if (err()['senha']) { <span class="err">{{ err()['senha'] }}</span> }
            </div>
            <button class="btn-fire center" type="submit">Entrar</button>
            <button class="link" type="button" (click)="demo()" style="justify-self: center">Usar conta de demonstração</button>
          </form>
        } @else {
          <form class="box" (ngSubmit)="cadastrar()" novalidate>
            <div class="field">
              <label for="cd-nome">Nome completo</label>
              <input class="inp" id="cd-nome" name="nome" autocomplete="name" [(ngModel)]="cd.nome" [attr.aria-invalid]="err()['nome'] ? true : null" />
              @if (err()['nome']) { <span class="err">{{ err()['nome'] }}</span> }
            </div>
            <div class="field">
              <label for="cd-email">E-mail</label>
              <input class="inp" id="cd-email" name="email" type="email" autocomplete="email" [(ngModel)]="cd.email" [attr.aria-invalid]="err()['email'] ? true : null" />
              @if (err()['email']) { <span class="err">{{ err()['email'] }}</span> }
            </div>
            <div class="field">
              <label for="cd-tel">Celular</label>
              <input class="inp" id="cd-tel" name="tel" type="tel" autocomplete="tel" [(ngModel)]="cd.tel" placeholder="(38) 99999-0000" [attr.aria-invalid]="err()['tel'] ? true : null" />
              @if (err()['tel']) { <span class="err">{{ err()['tel'] }}</span> }
            </div>
            <div class="field">
              <label for="cd-senha">Senha</label>
              <input class="inp" id="cd-senha" name="senha" type="password" autocomplete="new-password" [(ngModel)]="cd.senha" placeholder="Mínimo de 6 caracteres" [attr.aria-invalid]="err()['senha'] ? true : null" />
              @if (err()['senha']) { <span class="err">{{ err()['senha'] }}</span> }
            </div>
            <button class="btn-fire center" type="submit">Criar conta</button>
          </form>
        }
        <p class="hint"><svg dgIcon="lock"></svg><span>Sua senha é guardada com criptografia no servidor (RNF03).</span></p>
      </div>
    </div>
  `,
})
export class Login {
  protected readonly store = inject(Store);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly aba = signal<'entrar' | 'criar'>('entrar');
  protected readonly err = signal<Record<string, string>>({});
  protected lg = { email: '', senha: '' };
  protected cd = { nome: '', email: '', tel: '', senha: '' };

  protected trocar(a: 'entrar' | 'criar') {
    this.aba.set(a);
    this.err.set({});
  }
  protected demo() {
    this.lg = { email: 'ana.souza@email.com', senha: 'demo1234' };
  }

  protected async entrar() {
    const err: Record<string, string> = {};
    if (!emailValido(this.lg.email)) err['email'] = 'Informe um e-mail válido.';
    if (this.lg.senha.length < 6) err['senha'] = 'A senha tem no mínimo 6 caracteres.';
    this.err.set(err);
    if (Object.keys(err).length) return;
    try {
      await this.concluir(await this.api.auth.login(this.lg.email, this.lg.senha));
    } catch (e) {
      this.err.set(this.store.erro(e));
    }
  }

  protected async cadastrar() {
    const f = this.cd, err: Record<string, string> = {};
    if (f.nome.trim().split(/\s+/).length < 2) err['nome'] = 'Informe nome e sobrenome.';
    if (!emailValido(f.email)) err['email'] = 'Informe um e-mail válido.';
    if (f.tel.replace(/\D/g, '').length < 10) err['tel'] = 'Informe o celular com DDD.';
    if (f.senha.length < 6) err['senha'] = 'Use pelo menos 6 caracteres.';
    this.err.set(err);
    if (Object.keys(err).length) return;
    try {
      await this.concluir(await this.api.auth.cadastro(f));
    } catch (e) {
      this.err.set(this.store.erro(e));
    }
  }

  private async concluir(u: Usuario) {
    await this.store.entrar(u);
    const destino = this.store.pendente ?? '/';
    this.store.pendente = null;
    await this.router.navigateByUrl(destino);
    this.store.toast(`Olá, ${first(u.nome)}!`);
  }
}
