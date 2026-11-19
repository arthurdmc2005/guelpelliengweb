import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { SVG } from '../shared/svg.components';

/** Faixa laranja de título com chamas (função band() do protótipo). */
@Component({
  selector: 'dg-band',
  imports: [...SVG],
  template: `<section class="band">
      <div class="wrap band-in">
        <div class="band-row">
          @if (voltar()) {
            <button class="iconbtn" (click)="router.navigateByUrl(voltar())" aria-label="Voltar"><svg dgIcon="back"></svg></button>
          }
          <h1>{{ titulo() }}</h1>
        </div>
        <ng-content />
      </div>
      <div class="flames"></div>
    </section>`,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Band {
  protected readonly router = inject(Router);
  readonly titulo = input.required<string>();
  readonly voltar = input('');
}

/** Estado vazio com ilustração e botão. */
@Component({
  selector: 'dg-empty',
  imports: [...SVG],
  template: `<div class="empty">
    <span class="art"><svg [dgArt]="art()"></svg></span>
    <h2>{{ titulo() }}</h2>
    <p class="muted">{{ texto() }}</p>
    <button class="btn-fire center auto" (click)="router.navigateByUrl(destino())" style="padding-inline: 28px">{{ botao() }}</button>
  </div>`,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Empty {
  protected readonly router = inject(Router);
  readonly art = input('burger-classico');
  readonly titulo = input.required<string>();
  readonly texto = input('');
  readonly botao = input('Ver cardápio');
  readonly destino = input('/');
}
