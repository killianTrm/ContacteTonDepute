import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Reseau } from '../reseau/reseau';
import { Deputes } from './deputes';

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

const repondreSujets = () =>
  TestBed.inject(HttpTestingController)
    .expectOne((req) => req.url.includes('ou_en_est_le_texte'))
    .flush({ data: [{ titre: 'Corse', resume: '', ou_en_est_le_texte: 'Au Sénat.' }] });

describe('Deputes', () => {
  it('liste les députés de la région, triés, puis filtre par département', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    // Le fond dessiné sur canvas n'existe pas sous jsdom.
    TestBed.overrideComponent(Deputes, {
      remove: { imports: [Reseau] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(Deputes);
    const page = fixture.nativeElement as HTMLElement;
    const choisir = (index: number, value: string) => {
      const select = page.querySelectorAll('select')[index];
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const liens = () => [...page.querySelectorAll('li a')].map((a) => a.getAttribute('href'));

    fixture.detectChanges();
    repondreSujets();
    choisir(0, '2a,2b');
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.includes('departementCode__in=2a,2b&'))
      .flush({ data: [depute('c', '2b', 1), depute('b', '2a', 2), depute('a', '2a', 1)] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(liens()).toEqual(['a', 'b', 'c'].map((id) => `mailto:${id}@assemblee-nationale.fr`));

    choisir(1, '2b');
    expect(liens()).toEqual(['mailto:c@assemblee-nationale.fr']);
  });

  it('préremplit le mail une fois le code postal vérifié', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    TestBed.overrideComponent(Deputes, {
      remove: { imports: [Reseau] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(Deputes);
    fixture.componentRef.setInput('sujet', 'Taxe gigaOctet');
    fixture.detectChanges();
    repondreSujets();
    const lien = () => fixture.componentInstance['lienMail'](depute('a', '33', 1));
    const champs = (fixture.nativeElement as HTMLElement).querySelectorAll('input');
    ['Zoé', 'L’Hôte & $& fils', '33000'].forEach((valeur, i) => {
      champs[i].value = valeur;
      champs[i].dispatchEvent(new Event('input'));
    });
    fixture.detectChanges();
    expect(lien()).toBe('mailto:a@assemblee-nationale.fr');

    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.includes('codePostal=33000'))
      .flush([{ nom: 'Bordeaux' }]);
    await fixture.whenStable();
    const url = new URL(lien());
    expect(url.searchParams.get('subject')).toContain('Taxe gigaOctet');
    expect(url.searchParams.get('body')).toMatch(/Zoé L’Hôte & \$& fils\r\nBordeaux \(33000\)$/);
    expect(url.searchParams.get('body')).not.toContain('[');

    fixture.componentRef.setInput('sujet', 'Corse');
    const generique = new URL(lien());
    expect(generique.searchParams.get('subject')).toContain('Corse');
    expect(generique.searchParams.get('body')).toContain('« Corse »');
    expect(generique.searchParams.get('body')).not.toContain('[');
  });
});
