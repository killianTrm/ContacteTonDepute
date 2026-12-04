import { computed, Injectable, linkedSignal, signal } from '@angular/core';
import { apiCommunes, apiDeputes } from '../api';
import { apiOuCopie } from '../api-ou-copie';

interface Commune {
  nom: string;
  codesPostaux: string[];
  departement: { code: string; nom: string };
  region: { nom: string };
}

interface Depute {
  id: string;
  nom: string;
  prenom: string;
  groupe: string;
  departementNom: string;
  departementCode: string;
  circo: number;
  mail: string;
}

/** Réponses au formulaire : gardées en mémoire seulement, elles disparaissent avec l'onglet. */
@Injectable({ providedIn: 'root' })
export class Contact {
  readonly prenom = signal('');
  readonly nom = signal('');
  readonly codePostal = signal('');

  // Les copies JSON contiennent toute la France : on refait le tri ici.
  readonly resultatCommunes = apiOuCopie<Commune>(
    () =>
      /^\d{5}$/.test(this.codePostal())
        ? `${apiCommunes}&codePostal=${this.codePostal()}`
        : undefined,
    'communes.json',
  );
  readonly communes = computed(() =>
    this.resultatCommunes
      .value()
      .filter((commune) => commune.codesPostaux.includes(this.codePostal())),
  );
  readonly commune = linkedSignal(() =>
    this.communes().length === 1 ? this.communes()[0] : undefined,
  );

  private readonly departement = computed(() => {
    const code = this.commune()?.departement.code.toLowerCase(); // la Corse est en « 2a » et « 2b »
    return code === '978' ? '977' : code; // Saint-Martin et Saint-Barthélemy ont le même député
  });
  readonly resultatDeputes = apiOuCopie<Depute>(
    () =>
      this.departement() ? `${apiDeputes}&departementCode__exact=${this.departement()}` : undefined,
    'deputes.json',
  );
  readonly deputes = computed(() =>
    this.resultatDeputes
      .value()
      .filter((depute) => depute.departementCode === this.departement())
      .sort((a, b) => a.circo - b.circo),
  );

  readonly complet = computed(
    () => !!(this.prenom().trim() && this.nom().trim() && this.commune()),
  );
}
