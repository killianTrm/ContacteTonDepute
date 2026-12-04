import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Tous } from './tous';

describe('Tous', () => {
  it('cherche sans tenir compte des accents et cache les textes périmés', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(Tous);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne((req) => req.url.includes('tabular-api')).flush({ data: [] });
    const texte = (titre: string, fin: string) => ({ titre, fin, ou_en_est_le_texte: '' });
    http.expectOne('textes.json').flush({
      data: [
        texte('Proposition de loi relative à la forêt', '9999-01-01'),
        texte('Collèges', '9999-01-01'),
        texte('Forêt ancienne', '2020-01-01'),
      ],
    });
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const titres = () => [...page.querySelectorAll('li h2')].map((h2) => h2.textContent);
    expect(titres()).toEqual(['La forêt', 'Collèges']);

    const champ = page.querySelector('input')!;
    champ.value = 'foret';
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(titres()).toEqual(['La forêt']);
    expect(page.querySelector('li a')!.getAttribute('href')).toBe(
      '/sujet?sujet=Proposition%20de%20loi%20relative%20%C3%A0%20la%20for%C3%AAt',
    );
  });
});
