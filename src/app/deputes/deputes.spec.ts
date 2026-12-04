import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { Cadre } from '../cadre/cadre';
import { Reseau } from '../reseau/reseau';

const depute = (id: string, departementCode: string, circo: number) => ({
  id,
  nom: id,
  prenom: 'Camille',
  groupe: 'Groupe',
  departementNom: `Département ${departementCode}`,
  departementCode,
  circo,
  mail: `${id}@assemblee-nationale.fr`,
});

describe('Deputes', () => {
  it('exige le formulaire, puis propose un mail pour et un mail contre', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClientTesting()],
    });
    // Le fond dessiné sur canvas n'existe pas sous jsdom.
    TestBed.overrideComponent(Cadre, {
      remove: { imports: [Reseau] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/deputes?sujet=Corse');
    const repondre = async (url: string, reponse: object) => {
      harness.detectChanges();
      http.expectOne((req) => req.url.includes(url)).flush(reponse);
      await harness.fixture.whenStable();
    };
    const page = harness.fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/formulaire?sujet=Corse');
    await repondre('ou_en_est_le_texte', {
      data: [{ titre: 'Corse', resume: '', ou_en_est_le_texte: 'Au Sénat.' }],
    });
    const formulaire = page.querySelector('form')!;
    expect(formulaire.checkValidity()).toBe(false);

    ['Zoé', 'L’Hôte & fils', '20000'].forEach((valeur, i) => {
      const champ = page.querySelectorAll('input')[i];
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
    });
    const commune = (nom: string) => ({
      nom,
      codesPostaux: ['20000'],
      departement: { code: '2A', nom: 'Corse-du-Sud' },
      region: { nom: 'Corse' },
    });
    await repondre('codePostal=20000', [commune('Ajaccio'), commune('Alata')]);
    expect(formulaire.checkValidity()).toBe(false);
    const choix = page.querySelector('select')!;
    choix.value = 'Ajaccio';
    choix.dispatchEvent(new Event('change'));
    // Comme la copie JSON, la réponse contient aussi un autre département.
    await repondre('departementCode__exact=2a', {
      data: [depute('c', '2b', 1), depute('b', '2a', 2), depute('a', '2a', 1)],
    });
    expect(formulaire.checkValidity()).toBe(true);
    expect(formulaire.textContent).toContain('Département : Corse-du-Sud. Région : Corse.');

    formulaire.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    expect(router.url).toBe('/deputes?sujet=Corse');

    const liens = [...page.querySelectorAll<HTMLAnchorElement>('li a')].map((a) => new URL(a.href));
    expect(liens.map((lien) => lien.pathname[0])).toEqual(['a', 'a', 'b', 'b']);
    expect(liens[0].searchParams.get('subject')).toBe('Soutien au texte « Corse »');
    expect(liens[1].searchParams.get('subject')).toBe('Opposition au texte « Corse »');
    expect(liens[0].searchParams.get('body')).toContain('voter en sa faveur');
    expect(liens[1].searchParams.get('body')).toContain('voter contre');
    expect(liens[0].searchParams.get('body')).toMatch(/Zoé L’Hôte & fils\r\nAjaccio \(20000\)$/);
  });
});
