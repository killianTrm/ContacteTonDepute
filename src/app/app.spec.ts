import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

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

describe('App', () => {
  it('liste les députés de la région, triés, puis filtre par département', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    const choisir = (index: number, value: string) => {
      const select = page.querySelectorAll('select')[index];
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const liens = () => [...page.querySelectorAll('li a')].map((a) => a.getAttribute('href'));

    fixture.detectChanges();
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
});
