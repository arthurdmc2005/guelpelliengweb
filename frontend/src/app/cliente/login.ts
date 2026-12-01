import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { BAIRROS, first } from '../core/format';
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
            <h4 class="cd-end">Endereço de entrega</h4>
            <div class="field">
              <label for="cd-rua">Rua e número</label>
              <input class="inp" id="cd-rua" name="rua" autocomplete="street-address" [(ngModel)]="cd.rua" placeholder="Rua da Glória, 215" [attr.aria-invalid]="err()['rua'] ? true : null" />
              @if (err()['rua']) { <span class="err">{{ err()['rua'] }}</span> }
            </div>
            <div class="field">
              <label for="cd-bairro">Bairro</label>
              <select class="inp" id="cd-bairro" name="bairro" [(ngModel)]="cd.bairro" [attr.aria-invalid]="err()['bairro'] ? true : null">
                <option value="">Selecione</option>
                @for (b of bairros; track b) {
                  <option [value]="b">{{ b }}</option>
                }
              </select>
              @if (err()['bairro']) { <span class="err">{{ err()['bairro'] }}</span> }
            </div>
            <div class="field">
              <label for="cd-comp">Complemento ou referência <small>(opcional)</small></label>
              <input class="inp" id="cd-comp" name="comp" [(ngModel)]="cd.comp" placeholder="Casa azul, portão de madeira" />
            </div>
            <button class="btn-fire center" type="submit">Criar conta</button>
          </form>
        }
        <p class="hint"><svg dgIcon="lock"></svg><span>Sua senha é guardada com criptografia no servidor (RNF03).</span></p>
        <div class="demo" role="group" aria-labelledby="demo-titulo">
          <p id="demo-titulo"><strong>Recurso de demonstração:</strong> preenche o e-mail e a senha de uma conta de teste. Depois é só clicar em Entrar.</p>
          <div class="demo-contas">
            @for (c of contasDemo; track c.email) {
              <button class="btn-line" type="button" (click)="preencherDemo(c.email)">{{ c.rotulo }}</button>
            }
          </div>
        </div>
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

  /** Contas criadas por `npm run db:seed-usuarios` no backend (senha demo1234). */
  protected readonly contasDemo = [
    { rotulo: 'Entrar como cliente', email: 'ana.souza@email.com' },
    { rotulo: 'Entrar como gerente', email: 'carla@darkgrill.com' },
    { rotulo: 'Entrar como cozinha', email: 'cozinha@darkgrill.com' },
  ];

  protected preencherDemo(email: string) {
    this.trocar('entrar');
    this.lg = { email, senha: 'demo1234' };
  }
  protected cd = { nome: '', email: '', tel: '', senha: '', rua: '', bairro: '', comp: '' };
  protected readonly bairros = BAIRROS;

  protected trocar(a: 'entrar' | 'criar') {
    this.aba.set(a);
    this.err.set({});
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
    if (f.rua.trim().length < 5) err['rua'] = 'Informe a rua e o número.';
    if (!f.bairro) err['bairro'] = 'Escolha o bairro.';
    this.err.set(err);
    if (Object.keys(err).length) return;
    try {
      // cliente + primeiro endereço: o backend grava os dois numa transação só
      const { rua, bairro, comp, ...conta } = f;
      await this.concluir(await this.api.auth.cadastro({ ...conta, endereco: { apelido: 'Casa', rua, bairro, comp } }));
    } catch (e) {
      this.err.set(this.store.erro(e));
    }
  }

  private async concluir(u: Usuario) {
    await this.store.entrar(u);
    // Sem rota pendente, cada papel cai na sua tela (só redireciona; as rotas não são protegidas).
    const inicio = u.papel === 'gerente' ? '/gestao' : u.papel === 'cozinha' ? '/cozinha' : '/';
    const destino = this.store.pendente ?? inicio;
    this.store.pendente = null;
    await this.router.navigateByUrl(destino);
    this.store.toast(`Olá, ${first(u.nome)}!`);
  }
}
