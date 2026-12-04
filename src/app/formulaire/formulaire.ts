import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Contact } from './contact';

@Component({
  selector: 'app-formulaire',
  styleUrl: './formulaire.scss',
  templateUrl: './formulaire.html',
})
export class Formulaire {
  protected readonly contact = inject(Contact);
  private readonly router = inject(Router);

  /** Le navigateur n'envoie le formulaire que si tous les champs sont remplis. */
  protected suivant(evenement: Event): void {
    evenement.preventDefault();
    this.router.navigate(['/deputes'], { queryParamsHandling: 'preserve' });
  }
}
