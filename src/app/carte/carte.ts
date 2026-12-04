import { Component, ElementRef, inject, input } from '@angular/core';

/** Carte dont un clic suit le lien. Avec une souris ou un clavier, elle grandit et montre son contenu. */
@Component({
  selector: 'app-carte',
  host: { '(click)': 'cliquer($event)' },
  styleUrl: './carte.scss',
  template: `
    <h2>{{ titre() }}</h2>
    <div><ng-content /></div>
  `,
})
export class Carte {
  readonly titre = input.required<string>();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected cliquer(evenement: Event): void {
    const lien = this.element.querySelector('a');
    if (!lien?.contains(evenement.target as Node)) lien?.click();
  }
}
