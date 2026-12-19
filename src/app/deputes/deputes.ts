import { Component, inject, input } from '@angular/core';
import { Contact } from '../formulaire/contact';
import { lienMail, lienMailLibre } from './mails';

@Component({
  selector: 'app-deputes',
  styleUrl: './deputes.scss',
  templateUrl: './deputes.html',
})
export class Deputes {
  /** Paramètre « sujet » de l'URL, vérifié par Cadre. */
  readonly sujet = input.required<string>();
  protected readonly contact = inject(Contact);
  protected readonly lienMail = lienMail;
  protected readonly lienMailLibre = lienMailLibre;
}
