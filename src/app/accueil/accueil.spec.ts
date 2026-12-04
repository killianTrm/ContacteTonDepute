import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Accueil } from './accueil';
import { Sujets } from './sujets';

const loi = (titre: string, ou_en_est_le_texte: string, sources = '') => ({
  titre,
  resume: 'Résumé',
  ou_en_est_le_texte,
  mis_a_jour: '2026-11-30',
  page: 'https://hemicycle',
  sources,
});
const texte = (titre: string, prochain: string, page = 'https://assemblee/x') => ({
  ...loi(titre, 'En commission.'),
  resume: '',
  page,
  prochain,
  fin: '9999-12-31',
});

describe('Accueil', () => {
  it('relie chaque texte en discussion à sa fiche', async () => {
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
    // jsdom ne sait pas dessiner : chaque méthode du contexte devient sans effet.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: () => () => undefined }) as never,
    );
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(Accueil);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne((req) => req.url.includes('tabular-api'))
      .flush({
        data: [
          loi(
            'Budget (PLFSS)',
            'En nouvelle lecture.',
            'Dossier : https://assemblee/PLFSS | Autre',
          ),
          loi('Énergie', 'Remplacé par le décret n° 1, publié au Journal officiel du 13 février.'),
          loi('Loyers', 'Loi promulguée le 21 novembre 2026.'),
        ],
      });
    http.expectOne('textes.json').flush({
      data: [
        texte('Projet de loi relatif à la forêt', '9999-01-02'),
        texte('Projet de loi de financement', '9999-01-01', 'https://assemblee/PLFSS'),
        texte('Sans débat prévu', ''),
      ],
    });
    await fixture.whenStable();

    const liens = [...(fixture.nativeElement as HTMLElement).querySelectorAll('canvas ~ a')];
    expect(liens.map((a) => a.firstChild?.textContent?.trim())).toEqual(['Budget', 'La forêt']);
    expect(liens[0].getAttribute('href')).toBe('/sujet?sujet=Budget');
    const sujets = TestBed.inject(Sujets);
    expect(sujets.trouver('Budget')?.resume).toBe('Résumé');
    expect(sujets.attente().map(({ titre }) => titre)).toEqual(['Énergie']);
  });

  it('utilise la copie JSON quand l’API ne répond pas', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const sujets = TestBed.inject(Sujets);
    const http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne('textes.json').flush({ data: [] });
    http.expectOne((req) => req.url.includes('tabular-api')).error(new ProgressEvent('error'));
    await vi.waitFor(() => {
      TestBed.tick();
      http.expectOne('lois.json').flush({ data: [loi('Corse', 'Transmis au Sénat.')] });
    });
    await vi.waitFor(() => expect(sujets.attente()).toHaveLength(1));
  });
});
