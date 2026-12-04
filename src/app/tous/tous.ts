import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { court, Sujets } from '../accueil/sujets';
import { Carte } from '../carte/carte';

const simplifier = (texte: string) =>
  texte.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('’', "'").toLowerCase();

@Component({
  selector: 'app-tous',
  imports: [Carte, RouterLink],
  styleUrl: './tous.scss',
  templateUrl: './tous.html',
})
export class Tous {
  protected readonly sujets = inject(Sujets);
  protected readonly court = court;
  protected readonly recherche = signal('');
  protected readonly resultats = computed(() =>
    this.sujets
      .ouverts()
      .filter((texte) => simplifier(texte.titre).includes(simplifier(this.recherche().trim()))),
  );
}
