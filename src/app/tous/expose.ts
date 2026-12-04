// Aussi lu par enregistrer.mjs : pas d'import Angular ici.

const entites: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"' };
const decoder = (texte: string) =>
  texte.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tout, hexa, decimal, nom) =>
    nom
      ? (entites[nom] ?? tout)
      : String.fromCodePoint(hexa ? parseInt(hexa, 16) : parseInt(decimal, 10)),
  );

/** Premiers paragraphes de l'exposé des motifs d'un texte déposé, ou rien s'il n'en a pas. */
export function exposeDesMotifs(html: string): string[] {
  const lignes = html
    .replace(/<(style|script)[\s\S]*?<\/\1>/g, '')
    .replace(/<\/(p|div|h\d)>/g, '\0')
    .replace(/<[^>]+>/g, '')
    .split('\0')
    .map((ligne) =>
      decoder(ligne)
        .replace(/\(\s*\[\d+\]\s*\)/g, '') // appels de notes
        .replace(/\s+/g, ' ')
        .replace(/ ([,.])/g, '$1')
        .trim(),
    );
  const debut = lignes.findIndex((ligne) => /^expos[ée] des motifs/i.test(ligne));
  // Dans les budgets, chaque article a son propre exposé : il n'explique pas le texte entier.
  if (debut < 0 || lignes.slice(0, debut).some((ligne) => /^Article /i.test(ligne))) return [];
  const fin = lignes.findIndex(
    (ligne, i) => i > debut && /^Article (1|premier|unique)/i.test(ligne),
  );
  const extrait: string[] = [];
  for (const ligne of lignes.slice(debut + 1, fin < 0 ? undefined : fin)) {
    if (extrait.join('').length > 900) break;
    if (ligne.length > 60) extrait.push(ligne); // ni titres, ni « Mesdames, Messieurs »
  }
  return extrait;
}
