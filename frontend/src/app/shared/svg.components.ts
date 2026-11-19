import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { artInner, BIGFLAME, mark, P } from './svg';

/** Ícone de traço: <svg dgIcon="plus"></svg> */
@Component({
  selector: 'svg[dgIcon]',
  template: `<svg:path [attr.d]="d()" />`,
  host: {
    class: 'i', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly dgIcon = input.required<string>();
  protected readonly d = computed(() => P[this.dgIcon()] ?? '');
}

/** Ilustração de produto: <svg dgArt="burger-bacon"></svg> */
@Component({
  selector: 'svg[dgArt]',
  template: '',
  host: { viewBox: '0 0 100 100', 'aria-hidden': 'true', '[innerHTML]': 'html()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Art {
  private readonly san = inject(DomSanitizer);
  readonly dgArt = input.required<string>();
  // conteúdo gerado localmente (não vem do usuário), por isso é seguro liberar
  protected readonly html = computed(() => this.san.bypassSecurityTrustHtml(artInner(this.dgArt())));
}

/** Marca DarkGrill (chama + grelha). */
@Component({
  selector: 'dg-mark',
  template: '',
  host: { style: 'display: contents', '[innerHTML]': 'html' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Mark {
  protected readonly html = inject(DomSanitizer).bypassSecurityTrustHtml(mark());
}

/** Chama grande de fundo. */
@Component({
  selector: 'dg-bigflame',
  template: '',
  host: { style: 'display: contents', '[innerHTML]': 'html' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BigFlame {
  protected readonly html = inject(DomSanitizer).bypassSecurityTrustHtml(BIGFLAME);
}

export const SVG = [Icon, Art, Mark, BigFlame] as const;
