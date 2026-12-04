import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Accueil } from './accueil';
import { sujets } from './sujets';

describe('Accueil', () => {
  it('relie chaque sujet à la sélection de la région', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    // jsdom ne sait pas dessiner : chaque méthode du contexte devient sans effet.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: () => () => undefined }) as never,
    );
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();

    const liens = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    expect(liens.map((a) => a.textContent.trim())).toEqual(sujets.map((sujet) => sujet.nom));
    expect(liens[0].getAttribute('href')).toBe('/deputes?sujet=Taxe%20gigaOctet');
  });
});
