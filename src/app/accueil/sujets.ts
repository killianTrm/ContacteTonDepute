import { httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';

export interface Loi {
  cle: string;
  titre: string;
  resume: string;
  ou_en_est_le_texte: string;
  mis_a_jour: string;
  page: string;
}

interface Sujet {
  nom: string;
  /** Affichée au survol, sur 2 lignes au plus. */
  description: string;
  detail: string;
  amendement?: string;
  /** Texte de loi dont dépend le sujet ; absent tant que l'API n'a pas répondu. */
  loi?: Loi;
}

// « Lois et projets de loi expliqués » (Hémicycle, data.gouv.fr)
const API =
  'https://tabular-api.data.gouv.fr/api/resources/cc725dd6-8fe7-4b01-83f1-00b6a397939d/data/' +
  '?columns=cle,titre,resume,ou_en_est_le_texte,mis_a_jour,page&mis_a_jour__sort=desc&page_size=200';

// shortcut: l'API n'a pas de champ « statut », on le lit dans le texte ; à remplacer s'il apparaît.
const termine = /Journal officiel|Loi n°|promulguée|définitive/;

const gigaoctet: Sujet = {
  nom: 'Taxe gigaOctet',
  description: 'Taxer les entreprises selon les données envoyées aux internautes',
  detail:
    'Cet amendement au budget 2027 crée une taxe de 0,055 € par gigaoctet envoyé aux internautes en France, payée par les fournisseurs de contenus. Ses auteurs en attendent 10 milliards d’euros. Adopté le 30 octobre 2026 par 11 voix contre 10, il est tombé le 4 novembre, quand l’Assemblée a rejeté le texte.',
  amendement:
    'https://www.assemblee-nationale.fr/dyn/17/amendements/AMANR5L17PO838901B3210P1D1N001358',
};

@Injectable({ providedIn: 'root' })
export class Sujets {
  readonly lois = httpResource<{ data: Loi[] }>(() => API);

  readonly liste = computed((): Sujet[] => {
    const lois = this.lois.hasValue() ? this.lois.value().data : [];
    return [
      { ...gigaoctet, loi: lois.find((loi) => loi.cle === 'plf-2027') },
      ...lois
        .filter((loi) => !termine.test(loi.ou_en_est_le_texte))
        .slice(0, 4) // au-delà, les titres longs se chevauchent sur mobile
        .map((loi) => ({
          nom: loi.titre.replace(/ \(.*\)/, ''),
          description: loi.resume,
          detail: loi.resume,
          loi,
        })),
    ];
  });
}
