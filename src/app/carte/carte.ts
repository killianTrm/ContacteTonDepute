import { Component, ElementRef, inject, input } from '@angular/core';

/** Carte qui grossit au survol, au clic ou au clavier. Un clic suit le lien de son contenu. */
@Component({
  selector: 'app-carte',
  host: { tabindex: '-1', '(pointerdown)': 'noter()', '(click)': 'cliquer($event)' },
  styleUrl: './carte.scss',
  template: `
    <h3>{{ titre() }}</h3>
    <div><ng-content /></div>
  `,
})
export class Carte {
  readonly titre = input.required<string>();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private ouverte = false;

  protected noter(): void {
    this.ouverte = this.element.matches(':hover, :focus-within');
  }

  /** Sur écran tactile, sans survol, le premier toucher ouvre seulement la carte. */
  protected cliquer(evenement: Event): void {
    const lien = this.element.querySelector('a');
    if (lien?.contains(evenement.target as Node)) return;
    if (this.ouverte) lien?.click();
    else this.element.focus();
  }
}
