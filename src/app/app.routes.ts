import { Routes } from '@angular/router';
import { Accueil } from './accueil/accueil';
import { Deputes } from './deputes/deputes';

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Contacte ton député', component: Accueil },
  { path: 'deputes', title: 'Choisis ta région | Contacte ton député', component: Deputes },
  { path: '**', redirectTo: '' },
];
