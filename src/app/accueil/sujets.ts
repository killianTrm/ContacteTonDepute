import { computed, Injectable } from '@angular/core';
import { apiLois } from '../api';
import { apiOuCopie } from '../api-ou-copie';

export interface Loi {
  titre: string;
  resume: string;
  ou_en_est_le_texte: string;
  mis_a_jour: string;
  page: string;
}

// shortcut: l'API n'a pas de champ « statut », on le lit dans le texte ; à remplacer s'il apparaît.
const termine = /Journal officiel|Loi n°|promulguée|définitive/;

@Injectable({ providedIn: 'root' })
export class Sujets {
  readonly lois = apiOuCopie<Loi>(() => apiLois, 'lois.json');

  /** Textes encore en discussion. */
  readonly liste = computed(() =>
    this.lois
      .value()
      .filter((loi) => !termine.test(loi.ou_en_est_le_texte))
      .slice(0, 4) // au-delà, les titres longs se chevauchent sur mobile
      .map((loi) => ({ ...loi, titre: loi.titre.replace(/ \(.*\)/, '') })),
  );

  trouver(titre?: string): Loi | undefined {
    return this.liste().find((loi) => loi.titre === titre);
  }
}
