import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  forceCollide,
  forceLink,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from 'd3-force';

interface Neurone extends SimulationNodeDatum {
  cibleX: number;
  cibleY: number;
  rayon: number;
  phase: number;
  sujet?: string;
}

interface Synapse {
  source: Neurone;
  target: Neurone;
  phase: number;
}

@Component({
  selector: 'app-reseau',
  imports: [RouterLink],
  host: { '(window:resize)': 'construire()' },
  styleUrl: './reseau.scss',
  templateUrl: './reseau.html',
})
export class Reseau {
  /** Sans sujet, le réseau sert de fond fixe. */
  readonly sujets = input<string[]>([]);

  protected readonly points = signal<Neurone[]>([]);
  protected readonly fige = signal(matchMedia('(prefers-reduced-motion: reduce)').matches);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private neurones: Neurone[] = [];
  private synapses: Synapse[] = [];
  private actif?: Neurone;
  private temps = 0;
  private image = 0;

  constructor() {
    afterNextRender(() => {
      this.construire();
      if (this.sujets().length && !this.fige()) this.animer();
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.image));
  }

  protected basculer(): void {
    this.fige.update((fige) => !fige);
    if (this.fige()) cancelAnimationFrame(this.image);
    else this.animer();
  }

  protected activer(point?: Neurone): void {
    this.actif = point;
    this.dessiner();
  }

  /** Les coordonnées partent du centre de l'écran, où se trouve l'image. */
  protected construire(): void {
    const canvas = this.canvas().nativeElement;
    const largeur = canvas.clientWidth / 2;
    const hauteur = canvas.clientHeight / 2;
    const ratio = Math.min(devicePixelRatio, 2);
    const pixelsX = Math.round(largeur * 2 * ratio);
    const pixelsY = Math.round(hauteur * 2 * ratio);
    // Sur mobile, la barre d'adresse déclenche « resize » au défilement sans changer le canvas.
    if (canvas.width === pixelsX && canvas.height === pixelsY) return;
    canvas.width = pixelsX;
    canvas.height = pixelsY;
    canvas.getContext('2d')!.setTransform(ratio, 0, 0, ratio, largeur * ratio, hauteur * ratio);

    const centre: Neurone = {
      cibleX: 0,
      cibleY: 0,
      fx: 0,
      fy: 0,
      rayon: Math.min(largeur * 0.6, 208) + 16,
      phase: 0,
    };
    // Premier sujet là où il reste de la place : sur le côté en paysage, au-dessus en portrait.
    const depart = largeur > hauteur ? -0.5 : -Math.PI / 2;
    const points = this.sujets().map((sujet, i): Neurone => {
      const angle = depart + (i * 2 * Math.PI) / this.sujets().length;
      const distance = centre.rayon + 110;
      return {
        sujet,
        cibleX: Math.cos(angle) * distance,
        cibleY: Math.sin(angle) * distance,
        rayon: 80,
        phase: 0,
      };
    });
    const libres = Array.from(
      { length: Math.min(160, Math.max(50, (largeur * hauteur) / 2000)) },
      (): Neurone => ({
        cibleX: (Math.random() * 2 - 1) * largeur,
        cibleY: (Math.random() * 2 - 1) * hauteur,
        rayon: 18,
        phase: Math.random() * 2 * Math.PI,
      }),
    ).filter((n) => !points.length || Math.hypot(n.cibleX, n.cibleY) > centre.rayon);
    const neurones = points.length ? [centre, ...points, ...libres] : libres;
    const relier = (source: Neurone, target: Neurone): Synapse => ({
      source,
      target,
      phase: Math.random() * 6,
    });
    const synapses = [
      ...points.map((point) => relier(centre, point)),
      ...[...points, ...libres].flatMap((source) =>
        plusProches(source, libres).map((target) => relier(source, target)),
      ),
    ];

    forceSimulation(neurones)
      .force(
        'x',
        forceX<Neurone>((n) => n.cibleX),
      )
      .force(
        'y',
        forceY<Neurone>((n) => n.cibleY),
      )
      .force('synapses', forceLink<Neurone, Synapse>(synapses).distance(60).strength(0.02))
      .force(
        'collision',
        forceCollide<Neurone>((n) => n.rayon),
      )
      .force('bords', () => {
        for (const n of neurones) {
          n.x = Math.max(n.rayon - largeur, Math.min(largeur - n.rayon, n.x!));
          n.y = Math.max(n.rayon - hauteur, Math.min(hauteur - n.rayon, n.y!));
        }
      })
      .stop()
      .tick(300);

    // L'animation fait dériver chaque neurone autour de la position trouvée par d3-force.
    for (const n of neurones) {
      n.cibleX = n.x!;
      n.cibleY = n.y!;
    }
    this.neurones = neurones;
    this.synapses = synapses;
    this.points.set(points);
    this.dessiner();
  }

  private animer(): void {
    this.temps++;
    for (const n of this.neurones) {
      if (n.sujet || n.fx === 0) continue;
      n.x = n.cibleX + Math.cos(this.temps / 90 + n.phase) * 6;
      n.y = n.cibleY + Math.sin(this.temps / 110 + n.phase) * 6;
    }
    this.dessiner();
    this.image = requestAnimationFrame(() => this.animer());
  }

  private dessiner(): void {
    const canvas = this.canvas().nativeElement;
    const contexte = canvas.getContext('2d')!;
    contexte.clearRect(-canvas.width, -canvas.height, canvas.width * 2, canvas.height * 2);
    contexte.fillStyle = contexte.strokeStyle = '#000091';
    const disque = (x: number, y: number, rayon: number, opacite: number) => {
      contexte.globalAlpha = opacite;
      contexte.beginPath();
      contexte.arc(x, y, rayon, 0, 2 * Math.PI);
      contexte.fill();
    };

    for (const { source, target, phase } of this.synapses) {
      const versSujet = source.fx === 0;
      const active = versSujet && target === this.actif;
      contexte.globalAlpha = active ? 0.9 : 0.25;
      contexte.lineWidth = active ? 2 : 1;
      contexte.beginPath();
      contexte.moveTo(source.x!, source.y!);
      contexte.lineTo(target.x!, target.y!);
      contexte.stroke();

      const avance = (this.temps / (active ? 60 : 140) + phase) % (versSujet ? 1 : 6);
      if (avance < 1) {
        const x = source.x! + (target.x! - source.x!) * avance;
        const y = source.y! + (target.y! - source.y!) * avance;
        disque(x, y, 8, 0.2);
        disque(x, y, 3, 1);
      }
    }
    for (const n of this.neurones) disque(n.x!, n.y!, 5, 1);
  }
}

function plusProches(neurone: Neurone, autres: Neurone[]): Neurone[] {
  const distance = (n: Neurone) => Math.hypot(n.cibleX - neurone.cibleX, n.cibleY - neurone.cibleY);
  return autres
    .filter((autre) => autre !== neurone)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 3);
}
