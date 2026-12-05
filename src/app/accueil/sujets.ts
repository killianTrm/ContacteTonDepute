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

/** Résumé d'Hémicycle. Les listes sont séparées par « | ». */
interface Resume extends Loi {
  sources: string;
  contenu: string;
  arguments_partisans: string;
  arguments_opposants: string;
}

/** Texte à l'ordre du jour de l'Assemblée. Dates au format AAAA-MM-JJ. */
interface Texte extends Loi {
  auteurs: string;
  rapporteurs: string;
  commission: string;
  /** Adresses du texte actuel et du texte d'origine, qui contient l'exposé des motifs. */
  texte: string;
  origine: string;
  expose: string[];
  /** Lignes du dispositif : « Article 1er », puis ses alinéas. */
  articles?: string[];
  hemicycle?: Resume;
  prochain: string;
  fin: string;
}

// shortcut: l'API n'a pas de champ « statut », on le lit dans le texte ; à remplacer s'il apparaît.
const termine = /(?<!décret[^.]*)Journal officiel|Loi n°|promulguée|définitive/;

/** « Proposition de loi visant à faciliter… » devient « Faciliter… ». */
export function court(titre = ''): string {
  const reste = titre.replace(/^(Projet|Proposition) de loi (visant|relati(f|ve)) à /, '');
  return reste.charAt(0).toUpperCase() + reste.slice(1);
}

@Injectable({ providedIn: 'root' })
export class Sujets {
  /** Résumés d'Hémicycle, avec l'adresse des dossiers officiels dans « sources ». */
  private readonly lois = apiOuCopie<Resume>(() => apiLois, 'lois.json');
  /** Textes de l'Assemblée choisis par enregistrer.mjs : il n'y a que le fichier, pas d'API. */
  readonly textes = apiOuCopie<Texte>(() => 'textes.json', 'textes.json');
  readonly chargement = computed(() => this.lois.isLoading() || this.textes.isLoading());

  private readonly aujourdhui = new Date().toISOString().slice(0, 10);
  private readonly enCours = computed(() =>
    this.lois
      .value()
      .filter((loi) => !termine.test(loi.ou_en_est_le_texte))
      .map((loi) => ({ ...loi, titre: loi.titre.replace(/ \(.*\)/, '') })),
  );

  /** Textes sur lesquels un député peut agir, avec le titre et le résumé d'Hémicycle s'ils existent. */
  readonly ouverts = computed(() =>
    this.chargement()
      ? []
      : this.textes
          .value()
          .filter((texte) => texte.fin >= this.aujourdhui)
          .map((texte): Texte => {
            const loi = this.enCours().find(({ sources }) => sources.includes(texte.page));
            return loi ? { ...texte, titre: loi.titre, resume: loi.resume, hemicycle: loi } : texte;
          }),
  );

  /** Les textes débattus le plus prochainement. */
  readonly accueil = computed(
    () =>
      this.ouverts()
        .filter((texte) => texte.prochain >= this.aujourdhui)
        .sort((a, b) => a.prochain.localeCompare(b.prochain))
        .slice(0, 4), // au-delà, les titres longs se chevauchent sur mobile
  );

  /** Textes en cours, mais pas à l'ordre du jour de l'Assemblée. */
  readonly attente = computed(() =>
    this.chargement()
      ? []
      : this.enCours().filter((loi) => !this.ouverts().some(({ titre }) => titre === loi.titre)),
  );

  trouver(titre?: string): Texte | undefined {
    return this.ouverts().find((texte) => texte.titre === titre);
  }
}
