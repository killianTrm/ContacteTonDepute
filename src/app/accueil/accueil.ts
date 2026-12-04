import { Component, inject } from '@angular/core';
import { Reseau } from '../reseau/reseau';
import { Sujets } from './sujets';

@Component({
  selector: 'app-accueil',
  imports: [Reseau],
  styleUrl: './accueil.scss',
  templateUrl: './accueil.html',
})
export class Accueil {
  protected readonly sujets = inject(Sujets);
}
