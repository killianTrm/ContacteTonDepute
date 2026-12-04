import { textesOuverts, type Dossier, type Reunion } from './selection';

const acte = (codeActe: string, libelle?: string, dateActe = '2026-11-01') => ({
  codeActe,
  dateActe,
  statutConclusion: libelle ? { libelle } : null,
});
type Etape = ReturnType<typeof acte>;

const dossier = (uid: string, ...lectures: [string, ...Etape[]][]): Dossier => ({
  uid,
  legislature: '17',
  titreDossier: { titre: uid },
  procedureParlementaire: { libelle: 'Proposition de loi ordinaire' },
  actesLegislatifs: {
    acteLegislatif: lectures.map(([codeActe, ...etapes]) => ({
      codeActe,
      libelleActe: { libelleCourt: '1ère lecture' },
      actesLegislatifs: { acteLegislatif: etapes },
    })),
  },
});

const reunion = (dossierRef: string[], jour: string, etat = 'Confirmé', point = etat): Reunion => ({
  '@xsi:type': 'seance_type',
  timeStampDebut: `${jour}T15:00:00.000+01:00`,
  cycleDeVie: { etat },
  ODJ: {
    pointsODJ: {
      pointODJ: {
        cycleDeVie: { etat: point },
        typePointODJ: 'Discussion',
        dossiersLegislatifsRefs: { dossierRef },
      },
    },
  },
});

describe('textesOuverts', () => {
  const ouverts = (dossiers: Dossier[], reunions: Reunion[]) =>
    textesOuverts(dossiers, reunions, '2026-12-04').map((texte) => texte.titre);

  it('garde les textes à l’agenda ou avec un rapport récent', () => {
    const dossiers = ['à venir', 'récent', 'passé', 'annulé', 'supprimé'].map((uid) =>
      dossier(uid, ['AN1']),
    );
    dossiers.push(
      dossier('rapport', ['AN1', acte('AN1-COM-FOND-RAPPORT', '', '2026-11-20')]),
      dossier('vieux rapport', ['AN1', acte('AN1-COM-FOND-RAPPORT', '', '2026-11-19')]),
    );
    const reunions = [
      reunion(['à venir'], '2026-12-10'),
      reunion(['récent'], '2026-12-02'),
      reunion(['passé'], '2026-12-01'),
      reunion(['annulé'], '2026-12-10', 'Annulé', 'Confirmé'),
      reunion(['supprimé'], '2026-12-10', 'Confirmé', 'Supprimé'),
    ];
    expect(ouverts(dossiers, reunions)).toEqual(['à venir', 'récent', 'rapport']);
  });

  it('écarte les textes sur lesquels le député n’a plus la main', () => {
    const dossiers = [
      dossier('deuxième lecture', ['AN1', acte('AN1-DEBATS-DEC', 'adopté')], ['SN1'], ['AN2']),
      dossier('commission mixte', ['CMP', acte('CMP-DEC', 'Accord')]),
      dossier('motion repoussée', ['AN1', acte('AN1-DEBATS-MOTION-VOTE', 'rejetée')]),
      dossier('adopté', ['AN1', acte('AN1-DEBATS-DEC', 'adopté')]),
      dossier('au Sénat', ['AN1'], ['SN1']),
      dossier('rejet préalable', ['AN1', acte('AN1-DEBATS-MOTION-VOTE', 'Motion adoptée')]),
      dossier('49.3', ['ANNLEC', acte('ANNLEC-DGVT')]),
      dossier('retiré', ['AN1', acte('AN1-RTRINI')]),
      dossier('promulgué', ['AN1'], ['PROM', acte('PROM-PUB')]),
      dossier('conforme', ['SN1', acte('SN1-DEBATS-DEC', 'adoptée sans modification')], ['AN2']),
      dossier('jamais déposé'),
    ];
    const reunions = [
      reunion(
        dossiers.map((d) => d.uid),
        '2026-12-10',
      ),
    ];
    expect(ouverts(dossiers, reunions)).toEqual([
      'deuxième lecture',
      'commission mixte',
      'motion repoussée',
    ]);
  });
});
