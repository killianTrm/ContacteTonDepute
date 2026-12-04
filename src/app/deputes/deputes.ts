import { httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { mails } from '../accueil/mails';
import { Sujets } from '../accueil/sujets';
import { Reseau } from '../reseau/reseau';
import { regions } from './regions';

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

const API =
  'https://tabular-api.data.gouv.fr/api/resources/092bd7bb-1543-405b-b53c-932ebb49bb8e/data/';

@Component({
  selector: 'app-deputes',
  imports: [DatePipe, Reseau],
  styleUrl: './deputes.scss',
  templateUrl: './deputes.html',
})
export class Deputes {
  /** Paramètre « sujet » de l'URL. */
  readonly sujet = input<string>();
  protected readonly lois = inject(Sujets).lois;
  private readonly sujets = inject(Sujets).liste;
  protected readonly fiche = computed(() =>
    this.sujets().find((sujet) => sujet.nom === this.sujet()),
  );

  protected readonly prenom = signal('');
  protected readonly nom = signal('');
  protected readonly codePostal = signal('');
  protected readonly communes = httpResource<{ nom: string }[]>(() =>
    /^\d{5}$/.test(this.codePostal())
      ? `https://geo.api.gouv.fr/communes?codePostal=${this.codePostal()}&fields=nom`
      : undefined,
  );
  protected readonly commune = linkedSignal(() => {
    const communes = this.communes.hasValue() ? this.communes.value() : [];
    return communes.length === 1 ? communes[0].nom : '';
  });
  protected readonly complet = computed(
    () => !!(this.fiche() && this.prenom() && this.nom() && this.commune()),
  );

  protected readonly regions = regions;
  protected readonly region = signal('');
  protected readonly departement = linkedSignal({ source: this.region, computation: () => '' });

  // 200 par page : la plus grande région (Île-de-France) compte 97 députés.
  protected readonly resultat = httpResource<{ data: Depute[] }>(() =>
    this.region() ? `${API}?departementCode__in=${this.region()}&page_size=200` : undefined,
  );

  private readonly tous = computed(() =>
    this.resultat.hasValue()
      ? [...this.resultat.value().data].sort(
          (a, b) => a.departementCode.localeCompare(b.departementCode) || a.circo - b.circo,
        )
      : [],
  );
  protected readonly departements = computed(() => [
    ...new Map(this.tous().map((d) => [d.departementCode, d.departementNom])),
  ]);
  protected readonly deputes = computed(() =>
    this.tous().filter((d) => !this.departement() || d.departementCode === this.departement()),
  );

  protected lienMail(depute: Depute): string {
    const adresse = `mailto:${depute.mail}`;
    if (!this.complet()) return adresse;

    const mail = mails[Math.floor(Math.random() * mails.length)];
    const remplir = (texte: string) =>
      encodeURIComponent(
        texte
          .replaceAll('[Sujet]', () => this.fiche()!.nom)
          .replaceAll('[Prénom Nom]', () => `${this.prenom()} ${this.nom()}`)
          .replaceAll('[Commune / Code postal]', () => `${this.commune()} (${this.codePostal()})`)
          .replaceAll('[Commune]', () => this.commune())
          .replaceAll('\n', '\r\n'),
      );
    return `${adresse}?subject=${remplir(mail.objet)}&body=${remplir(mail.corps)}`;
  }
}
