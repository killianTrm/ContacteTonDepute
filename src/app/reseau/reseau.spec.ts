import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Reseau } from './reseau';

describe('Reseau', () => {
  it('se fige et repart quand la préférence « réduire les animations » change', async () => {
    const preference = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal('matchMedia', () => preference);
    const clearRect = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: (_, nom) => (nom === 'clearRect' ? clearRect : () => {}) }) as never,
    );
    const changer = (matches: boolean) => {
      preference.matches = matches;
      preference.dispatchEvent(new Event('change'));
      clearRect.mockClear();
    };
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Reseau);
    fixture.componentRef.setInput('sujets', [{ titre: 'Corse', resume: '' }]);
    await fixture.whenStable();
    clearRect.mockClear();
    await vi.waitFor(() => expect(clearRect).toHaveBeenCalled());

    changer(true);
    await new Promise((fin) => setTimeout(fin, 100));
    expect(clearRect).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();

    changer(false);
    await vi.waitFor(() => expect(clearRect).toHaveBeenCalled());
  });
});
