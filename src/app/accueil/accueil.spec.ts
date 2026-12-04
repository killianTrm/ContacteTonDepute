import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Accueil } from './accueil';
import type { Loi } from './sujets';

const loi = (titre: string, ou_en_est_le_texte: string): Loi => ({
  cle: titre,
  titre,
  resume: 'Résumé',
  ou_en_est_le_texte,
  mis_a_jour: '2026-11-30',
  page: '',
});

describe('Accueil', () => {
  it('relie chaque texte en discussion à la sélection de la région', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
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
    expect(liens.map((a) => a.firstChild?.textContent?.trim())).toEqual([
      'Taxe gigaOctet',
      'Corse',
    ]);
    expect(liens[0].getAttribute('href')).toBe('/deputes?sujet=Taxe%20gigaOctet');
  });
});
