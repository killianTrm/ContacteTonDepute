import { httpResource } from '@angular/common/http';
import { Component, computed, linkedSignal, signal } from '@angular/core';
import { regions } from './regions';

interface Depute {
  id: string;
  nom: string;
  prenom: string;
  groupe: string;
  departementNom: string;
  departementCode: string;
  circo: number;
  mail: string;
}

const API =
  'https://tabular-api.data.gouv.fr/api/resources/092bd7bb-1543-405b-b53c-932ebb49bb8e/data/';

@Component({
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly regions = regions;
  protected readonly region = signal('');
  protected readonly departement = linkedSignal({ source: this.region, computation: () => '' });

  // 200 par page : la plus grande région (Île-de-France) compte 97 députés.
  protected readonly resultat = httpResource<{ data: Depute[] }>(() =>
    this.region() ? `${API}?departementCode__in=${this.region()}&page_size=200` : undefined,
  );

  private readonly tous = computed(() =>
    this.resultat.hasValue()
      ? [...this.resultat.value().data].sort(
          (a, b) => a.departementCode.localeCompare(b.departementCode) || a.circo - b.circo,
        )
      : [],
  );
  protected readonly departements = computed(() => [
    ...new Map(this.tous().map((d) => [d.departementCode, d.departementNom])),
  ]);
  protected readonly deputes = computed(() =>
    this.tous().filter((d) => !this.departement() || d.departementCode === this.departement()),
  );
}
