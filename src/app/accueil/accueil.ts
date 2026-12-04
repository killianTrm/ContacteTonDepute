import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reseau } from '../reseau/reseau';
import { Sujets } from './sujets';

@Component({
  selector: 'app-accueil',
  imports: [Reseau, RouterLink],
  styleUrl: './accueil.scss',
  templateUrl: './accueil.html',
})
export class Accueil {
  protected readonly sujets = inject(Sujets);
}
