import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { Cadre } from '../cadre/cadre';
import { Contact } from '../formulaire/contact';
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

// jsdom ne sait pas ouvrir un <dialog>.
const showModal = vi.fn();
HTMLDialogElement.prototype.showModal = showModal;
HTMLDialogElement.prototype.close = vi.fn();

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
    http.expectOne('textes.json').flush({ data: [{ titre: 'Corse', fin: '9999-12-31' }] });
    http
      .expectOne('circonscriptions.json')
      .flush({ '2A004': [1, 2], '2A006': [1], '75001': [1], '75006': [2, 11] });
    await repondre('ou_en_est_le_texte', { data: [] });
    const formulaire = page.querySelector('form')!;
    expect(formulaire.checkValidity()).toBe(false);

    expect(showModal).toHaveBeenCalledOnce();
    const [oui, non] = page.querySelectorAll<HTMLButtonElement>('dialog button');
    non.click();
    await harness.fixture.whenStable();
    expect(page.querySelectorAll('input').length).toBe(1);
    oui.click();
    await harness.fixture.whenStable();

    ['Zoé', 'L’Hôte & fils', '20000'].forEach((valeur, i) => {
      const champ = page.querySelectorAll('input')[i];
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
    });
    const commune = (nom: string, code: string) => ({
      nom,
      code,
      codesPostaux: ['20000'],
      departement: { code: '2A', nom: 'Corse-du-Sud' },
      region: { nom: 'Corse' },
    });
    await repondre('codePostal=20000', [commune('Ajaccio', '2A004'), commune('Alata', '2A006')]);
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

    expect(page.querySelector('header a')!.getAttribute('href')).toBe('/');
    expect(page.querySelector('.retour')!.getAttribute('href')).toBe('/formulaire?sujet=Corse');

    const liens = [...page.querySelectorAll<HTMLAnchorElement>('li a')].map((a) => new URL(a.href));
    expect(liens.map((lien) => lien.pathname[0])).toEqual(['a', 'a', 'b', 'b']);
    expect(liens[0].searchParams.get('subject')).toBe('Soutien au texte « Corse »');
    expect(liens[1].searchParams.get('subject')).toBe('Opposition au texte « Corse »');
    expect(liens[0].searchParams.get('body')).toContain('voter en sa faveur');
    expect(liens[1].searchParams.get('body')).toContain('voter contre');
    const contact = TestBed.inject(Contact);
    contact.prerempli.set(false);
    await harness.fixture.whenStable();
    const libres = [...page.querySelectorAll<HTMLAnchorElement>('li a')];
    expect(libres.length).toBe(2);
    expect(new URL(libres[0].href).searchParams.get('body')).toBe(
      'Bonjour,\r\n\r\nJe vous écris à propos du texte « Corse ».\r\n\r\n',
    );
    // Ajaccio est partagée entre deux circonscriptions, Alata non.
    const elus = () =>
      [...page.querySelectorAll('.elu')].map((elu) => [
        elu.closest('li')!.querySelector('strong')!.textContent,
        elu.textContent,
      ]);
    expect(elus()).toEqual([
      ['Camille a', 'Élu de votre ville'],
      ['Camille b', 'Élu de votre ville'],
    ]);
    contact.commune.set(contact.communes()[1]);
    await harness.fixture.whenStable();
    expect(elus()).toEqual([['Camille a', 'Élu de votre circonscription']]);

    // À Paris, le code postal donne l'arrondissement.
    const paris = { ...commune('Paris', '75056'), departement: { code: '75', nom: 'Paris' } };
    const elusParis = async (codePostal: string) => {
      contact.codePostal.set(codePostal);
      await repondre(`codePostal=${codePostal}`, []);
      contact.commune.set(paris);
      await repondre('departementCode__exact=75', {
        data: [depute('d', '75', 1), depute('e', '75', 2), depute('f', '75', 11)],
      });
      return elus();
    };
    expect(await elusParis('75001')).toEqual([['Camille d', 'Élu de votre circonscription']]);
    expect(await elusParis('75006')).toEqual([
      ['Camille e', 'Élu de votre arrondissement'],
      ['Camille f', 'Élu de votre arrondissement'],
    ]);
    expect(page.querySelector('li strong')!.textContent).toBe('Camille e');
  });
});
