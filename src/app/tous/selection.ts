// Aussi lu par enregistrer.mjs : pas d'import Angular ici.
// Choisit les textes sur lesquels un député peut encore agir, d'après les données de l'Assemblée.

type Liste<T> = T | T[] | null | undefined;

export interface Acte {
  codeActe: string;
  dateActe?: string | null;
  libelleActe?: { libelleCourt: string };
  organeRef?: string | null;
  texteAssocie?: string | null;
  rapporteurs?: { rapporteur: Liste<{ acteurRef: string }> } | null;
  statutConclusion?: { libelle?: string } | null;
  actesLegislatifs?: { acteLegislatif: Liste<Acte> } | null;
}

export interface Dossier {
  uid: string;
  legislature: string;
  titreDossier: { titre: string; titreChemin?: string | null };
  procedureParlementaire: { libelle: string };
  initiateur?: { acteurs?: { acteur: Liste<{ acteurRef: string }> } | null } | null;
  actesLegislatifs?: { acteLegislatif: Liste<Acte> } | null;
}

interface Point {
  cycleDeVie?: { etat: string };
  typePointODJ?: string | null;
  dossiersLegislatifsRefs?: { dossierRef: Liste<string> } | null;
}

export interface Reunion {
  '@xsi:type': string;
  timeStampDebut: string;
  cycleDeVie: { etat: string };
  ODJ?: { pointsODJ?: { pointODJ: Liste<Point> } | null } | null;
}

const liste = <T>(valeur: Liste<T>): T[] => (valeur == null ? [] : ([valeur].flat() as T[]));
const actes = (parent: Pick<Acte, 'actesLegislatifs'>): Acte[] =>
  liste(parent.actesLegislatifs?.acteLegislatif).flatMap((acte) => [acte, ...actes(acte)]);
const decaler = (jour: string, jours: number) =>
  new Date(Date.parse(jour) + jours * 86_400_000).toISOString().slice(0, 10);
const enFrancais = (jour: string) =>
  new Date(jour).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

/** Promulgation, Conseil constitutionnel ou retrait : le parcours du texte est terminé. */
const fini = /^PROM|^CC-CONCLUSION|-RTRINI$/;
/** Vote sur l'ensemble à l'Assemblée, ou 49.3. */
const voteFinal = /^(AN.*|CMP)-(DEBATS(-AN)?-DEC|DGVT)$/;

/** Page du texte sur le site de l'Assemblée, d'après son identifiant (PIONANR5L17B3514). */
function pageTexte(uid = ''): string {
  const [, type, legislature, numero] = /^(PION|PRJL)ANR5L(\d+)B(\d+)$/.exec(uid) ?? [];
  if (!numero) return '';
  const nom = `l${legislature}b${numero}_${type === 'PION' ? 'proposition' : 'projet'}-loi`;
  return `https://www.assemblee-nationale.fr/dyn/${legislature}/textes/${nom}`;
}

/** `noms` : élus et commissions par identifiant. `aujourdhui` et les dates rendues sont au format AAAA-MM-JJ. */
export function textesOuverts(
  dossiers: Dossier[],
  reunions: Reunion[],
  noms: Map<string, string>,
  aujourdhui: string,
) {
  const nommer = (personnes: Liste<{ acteurRef: string }>) =>
    liste(personnes)
      .flatMap(({ acteurRef }) => noms.get(acteurRef) ?? [])
      .join(', ');
  const agenda = new Map<string, { jour: string; seance: boolean }[]>();
  for (const reunion of reunions) {
    const jour = reunion.timeStampDebut.slice(0, 10);
    if (jour < decaler(aujourdhui, -2)) continue;
    for (const point of liste(reunion.ODJ?.pointsODJ?.pointODJ)) {
      const etats = `${reunion.cycleDeVie.etat} ${point.cycleDeVie?.etat}`;
      if (/Annulé|Supprimé/.test(etats)) continue;
      if (!/Examen|Amendements|discussion|vote/i.test(point.typePointODJ ?? '')) continue;
      for (const uid of liste(point.dossiersLegislatifsRefs?.dossierRef)) {
        const seance = reunion['@xsi:type'] === 'seance_type';
        agenda.set(uid, [...(agenda.get(uid) ?? []), { jour, seance }]);
      }
    }
  }

  return dossiers.flatMap((dossier) => {
    if (!/^(Projet|Proposition)/.test(dossier.procedureParlementaire.libelle)) return [];
    const tous = actes(dossier);
    // « Sans modification » : les deux chambres ont voté le même texte.
    if (tous.some((a) => fini.test(a.codeActe))) return [];
    if (tous.some((a) => /sans modification/.test(a.statutConclusion?.libelle ?? ''))) return [];

    // Si la dernière étape est au Sénat, le député n'a pas la main.
    const lecture = liste(dossier.actesLegislatifs?.acteLegislatif).at(-1);
    if (!lecture || !/^(AN|CMP)/.test(lecture.codeActe)) return [];
    const etapes = actes(lecture);
    const rejetPrealable = (a: Acte) =>
      a.codeActe.endsWith('-MOTION-VOTE') && /adoptée/i.test(a.statutConclusion?.libelle ?? '');
    if (etapes.some((a) => voteFinal.test(a.codeActe) || rejetPrealable(a))) return [];

    const rendezVous = (agenda.get(dossier.uid) ?? []).sort((a, b) => a.jour.localeCompare(b.jour));
    const rapport = etapes
      .filter((a) => a.codeActe.includes('RAPPORT') && a.dateActe)
      .map((a) => a.dateActe!.slice(0, 10))
      .filter((jour) => jour > decaler(aujourdhui, -15) && jour <= aujourdhui)
      .sort()
      .at(-1);
    if (!rendezVous.length && !rapport) return [];

    const prochain = rendezVous.find(({ jour }) => jour >= aujourdhui) ?? rendezVous.at(-1);
    const suite = prochain
      ? `${prochain.seance ? 'séance publique' : 'commission'} le ${enFrancais(prochain.jour)}`
      : `rapport déposé le ${enFrancais(rapport!)}`;
    const assemblee = tous.filter((a) => a.codeActe.startsWith('AN'));
    const nomination = assemblee.filter(
      (a) => a.codeActe.endsWith('COM-FOND-NOMIN') && a.rapporteurs,
    );
    const saisie = assemblee.filter((a) => a.codeActe.endsWith('COM-FOND-SAISIE')).at(-1);
    const depots = tous
      .filter((a) => a.codeActe.endsWith('-DEPOT') && pageTexte(a.texteAssocie ?? ''))
      .map((a) => a.texteAssocie!);
    return {
      titre: dossier.titreDossier.titre,
      resume: '',
      ou_en_est_le_texte: `${lecture.libelleActe?.libelleCourt} : ${suite}.`,
      mis_a_jour: aujourdhui,
      page: `https://www.assemblee-nationale.fr/dyn/${dossier.legislature}/dossiers/${dossier.titreDossier.titreChemin || dossier.uid}`,
      auteurs: nommer(dossier.initiateur?.acteurs?.acteur),
      rapporteurs: nommer(nomination.at(-1)?.rapporteurs?.rapporteur),
      commission: noms.get(saisie?.organeRef ?? '') ?? '',
      texte: pageTexte(depots.at(-1)),
      // Seul le premier texte déposé contient l'exposé des motifs.
      depot: depots.at(0),
      origine: pageTexte(depots.at(0)),
      prochain: prochain?.jour ?? '',
      // Au-delà de cette date, le texte n'est plus affiché, même si le site n'a pas été reconstruit.
      fin: [
        rendezVous.length ? decaler(rendezVous.at(-1)!.jour, 2) : '',
        rapport ? decaler(rapport, 14) : '',
      ]
        .sort()
        .at(-1)!,
    };
  });
}
