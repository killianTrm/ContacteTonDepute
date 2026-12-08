import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {
  constructor() {
    const document = inject(DOCUMENT);
    // L'adresse officielle suit la page affichée, sinon Google prendrait chaque page pour un doublon de l'accueil.
    // Seul ?sujet= change le contenu : fbclid, utm… ne doivent pas créer de doublons.
    const router = inject(Router);
    router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((e) => {
        const arbre = router.parseUrl(e.urlAfterRedirects);
        const sujet = arbre.queryParams['sujet'];
        arbre.queryParams = sujet ? { sujet } : {};
        arbre.fragment = null;
        const url = 'https://xn--contacte-ton-dput-otbd.fr' + router.serializeUrl(arbre);
        document.querySelector('link[rel=canonical]')?.setAttribute('href', url);
        document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
      });
  }
}
