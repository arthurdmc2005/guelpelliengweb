import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { Store } from '../core/store';
import { BAIRROS } from '../core/format';
import type { Endereco } from '../core/models';

/** Formulário de endereço: cria um novo ou edita um existente (CRUD de endereços). */
@Component({
  selector: 'dg-endereco-form',
  imports: [FormsModule],
  host: { style: 'display: contents' },
  template: `
    <div class="newaddr">
      <h4>{{ endereco() ? 'Editar endereço' : 'Novo endereço' }}</h4>
      <div class="grid2">
        <div class="field">
          <label [for]="p + '-apelido'">Apelido <small>(ex.: Casa)</small></label>
          <input class="inp" [id]="p + '-apelido'" [(ngModel)]="f.apelido" placeholder="Casa" />
        </div>
        <div class="field">
          <label [for]="p + '-bairro'">Bairro</label>
          <select class="inp" [id]="p + '-bairro'" [(ngModel)]="f.bairro" [attr.aria-invalid]="err()['bairro'] ? true : null">
            <option value="">Selecione</option>
            @for (b of bairros; track b) {
              <option [value]="b">{{ b }}</option>
            }
          </select>
          @if (err()['bairro']) { <span class="err">{{ err()['bairro'] }}</span> }
        </div>
      </div>
      <div class="field">
        <label [for]="p + '-rua'">Rua e número</label>
        <input class="inp" [id]="p + '-rua'" [(ngModel)]="f.rua" placeholder="Rua da Glória, 215" [attr.aria-invalid]="err()['rua'] ? true : null" />
        @if (err()['rua']) { <span class="err">{{ err()['rua'] }}</span> }
      </div>
      <div class="field">
        <label [for]="p + '-comp'">Complemento ou referência <small>(opcional)</small></label>
        <input class="inp" [id]="p + '-comp'" [(ngModel)]="f.comp" placeholder="Casa azul, portão de madeira" />
      </div>
      <div class="row" style="justify-content: flex-end">
        <button class="btn-line" (click)="cancelado.emit()">Cancelar</button>
        <button class="btn-line btn-dark" (click)="salvar()">Salvar endereço</button>
      </div>
    </div>
  `,
})
export class EnderecoForm implements OnInit {
  private readonly api = inject(Api);
  private readonly store = inject(Store);
  readonly endereco = input<Endereco | null>(null);
  readonly salvo = output<Endereco>();
  readonly cancelado = output<void>();

  protected readonly bairros = BAIRROS;
  protected readonly p = 'ad' + Math.random().toString(36).slice(2, 6);
  protected readonly err = signal<Record<string, string>>({});
  protected f = { apelido: '', rua: '', bairro: '', comp: '' };

  ngOnInit() {
    const e = this.endereco();
    if (e) this.f = { apelido: e.apelido, rua: e.rua, bairro: e.bairro, comp: e.comp };
  }

  protected async salvar() {
    const u = this.store.usuario();
    if (!u) return;
    // validação rápida no front (o backend valida de novo)
    const err: Record<string, string> = {};
    if (this.f.rua.trim().length < 5) err['rua'] = 'Informe a rua e o número.';
    if (!this.f.bairro) err['bairro'] = 'Escolha o bairro.';
    this.err.set(err);
    if (Object.keys(err).length) return;
    try {
      const e = this.endereco();
      const salvo = e ? await this.api.enderecos.atualizar(u.id, e.id, this.f) : await this.api.enderecos.criar(u.id, this.f);
      await this.store.recarregarEnderecos();
      this.store.toast('Endereço salvo');
      this.salvo.emit(salvo);
    } catch (e) {
      this.err.set(this.store.erro(e));
    }
  }
}
