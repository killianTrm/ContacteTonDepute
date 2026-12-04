import { Component } from '@angular/core';
import { Reseau } from '../reseau/reseau';
import { sujets } from './sujets';

@Component({
  selector: 'app-accueil',
  imports: [Reseau],
  styleUrl: './accueil.scss',
  templateUrl: './accueil.html',
})
export class Accueil {
  protected readonly sujets = sujets.map((sujet) => sujet.nom);
}
