import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sujets } from '../accueil/sujets';

@Component({
  selector: 'app-sujet',
  imports: [DatePipe, RouterLink],
  styleUrl: './sujet.scss',
  templateUrl: './sujet.html',
})
export class Sujet {
  /** Paramètre « sujet » de l'URL. */
  readonly sujet = input<string>();
  private readonly sujets = inject(Sujets);
  /** Intertitres du dispositif. */
  protected readonly titre = /^(Article|TITRE|Chapitre|Section) /i;
  protected readonly fiche = computed(() => this.sujets.trouver(this.sujet()));
}
