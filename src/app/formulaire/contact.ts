import { httpResource } from '@angular/common/http';
import { computed, Injectable, linkedSignal, signal } from '@angular/core';
import { apiCommunes, apiDeputes } from '../api';
import { apiOuCopie } from '../api-ou-copie';

interface Commune {
  code: string;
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
  /** Mail prérempli, ou mail libre avec seulement l'introduction. */
  readonly prerempli = signal(true);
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
      .sort((a, b) => this.estElu(b) - this.estElu(a) || a.circo - b.circo),
  );

  // Une grande ville est partagée entre plusieurs circonscriptions.
  private readonly circonscriptions = httpResource<Record<string, number[]>>(
    () => 'circonscriptions.json',
  );
  readonly circos = computed(() => {
    const commune = this.commune()?.code;
    const code = commune === '75056' ? this.codePostal() : commune; // Paris : par arrondissement
    return (code && this.circonscriptions.hasValue() && this.circonscriptions.value()[code]) || [];
  });

  /** 1 pour un élu de la commune, à placer en premier. */
  private estElu({ circo }: Depute): number {
    return +this.circos().includes(circo);
  }

  readonly secteur = computed(() => {
    if (this.circos().length === 1) return 'circonscription';
    return this.commune()?.code === '75056' ? 'arrondissement' : 'ville';
  });

  readonly complet = computed(
    () =>
      !!this.commune() && (!this.prerempli() || !!(this.prenom().trim() && this.nom().trim())),
  );
}
