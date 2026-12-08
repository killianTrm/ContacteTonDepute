import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Router, Routes } from '@angular/router';
import { Accueil } from './accueil/accueil';
import { Cadre } from './cadre/cadre';
import { Deputes } from './deputes/deputes';
import { Contact } from './formulaire/contact';
import { Formulaire } from './formulaire/formulaire';
import { Mentions } from './mentions/mentions';
import { Sujet } from './sujet/sujet';
import { Tous } from './tous/tous';

/** Sans formulaire complet, le mail serait vide : retour au formulaire. */
const formulaireComplet = ({ queryParams }: ActivatedRouteSnapshot) =>
  inject(Contact).complet() || inject(Router).createUrlTree(['/formulaire'], { queryParams });

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Contacte ton député | Écrire à son député', component: Accueil },
  {
    path: '',
    component: Cadre,
    children: [
      { path: 'sujet', title: 'Le sujet | Contacte ton député', component: Sujet },
      {
        path: 'formulaire',
        title: 'Tes informations | Contacte ton député',
        component: Formulaire,
      },
      {
        path: 'deputes',
        title: 'Choisis ton député | Contacte ton député',
        component: Deputes,
        canActivate: [formulaireComplet],
      },
    ],
  },
  {
    path: 'sujets',
    title: 'Tous les sujets | Contacte ton député',
    component: Cadre,
    data: { titre: 'Tous les sujets' },
    children: [{ path: '', component: Tous }],
  },
  {
    path: 'mentions-legales',
    title: 'Mentions légales et confidentialité | Contacte ton député',
    component: Cadre,
    data: { titre: 'Mentions légales' },
    children: [{ path: '', component: Mentions }],
  },
  { path: '**', redirectTo: '' },
];
