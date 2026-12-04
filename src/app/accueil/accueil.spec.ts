import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Accueil } from './accueil';
import { Sujets, type Loi } from './sujets';

const loi = (titre: string, ou_en_est_le_texte: string): Loi => ({
  titre,
  resume: 'Résumé',
  ou_en_est_le_texte,
  mis_a_jour: '2026-11-30',
  page: '',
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
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.includes('tabular-api'))
      .flush({
        data: [
          loi('Corse (révision)', 'Transmis au Sénat.'),
          loi('Loyers', 'Loi promulguée le 21 novembre 2026.'),
        ],
      });
    await fixture.whenStable();

    const liens = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    expect(liens.map((a) => a.firstChild?.textContent?.trim())).toEqual(['Corse']);
    expect(liens[0].getAttribute('href')).toBe('/sujet?sujet=Corse');
  });

  it('utilise la copie JSON quand l’API ne répond pas', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const sujets = TestBed.inject(Sujets);
    const http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne((req) => req.url.includes('tabular-api')).error(new ProgressEvent('error'));
    await vi.waitFor(() => {
      TestBed.tick();
      http.expectOne('lois.json').flush({ data: [loi('Corse', 'Transmis au Sénat.')] });
    });
    await vi.waitFor(() => expect(sujets.trouver('Corse')).toBeDefined());
  });
});
