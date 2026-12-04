import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Sujets } from '../accueil/sujets';
import { Reseau } from '../reseau/reseau';

/** Fond, cadre blanc et titre communs aux étapes ; une étape ne s'affiche que si le sujet existe. */
@Component({
  selector: 'app-cadre',
  imports: [Reseau, RouterLink, RouterOutlet],
  styleUrl: './cadre.scss',
  templateUrl: './cadre.html',
})
export class Cadre {
  /** Paramètre « sujet » de l'URL. */
  readonly sujet = input<string>();
  /** Titre fixé par la route, pour une page sans sujet. */
  readonly titre = input<string>();
  protected readonly sujets = inject(Sujets);
  private readonly navigation = inject(Router).lastSuccessfulNavigation;
  /** Étape précédente. */
  protected readonly retour = computed(() => {
    const url = `${this.navigation()?.finalUrl}`;
    if (url.startsWith('/deputes')) return '/formulaire';
    if (url.startsWith('/formulaire')) return '/sujet';
    const fiche = this.fiche();
    return fiche && !this.sujets.accueil().includes(fiche) ? '/sujets' : '/';
  });
  protected readonly fiche = computed(() => this.sujets.trouver(this.sujet()));
}
