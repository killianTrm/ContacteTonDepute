// Aussi lu par enregistrer.mjs : pas d'import Angular ici.

const entites: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"' };
const decoder = (texte: string) =>
  texte.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tout, hexa, decimal, nom) =>
    nom
      ? (entites[nom] ?? tout)
      : String.fromCodePoint(hexa ? parseInt(hexa, 16) : parseInt(decimal, 10)),
  );

/** Exposé des motifs et articles d'un texte déposé. Un texte venu du Sénat n'a que ses articles. */
export function exposeDesMotifs(html: string): { expose: string[]; articles: string[] } {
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
    )
    // ni lignes vides, ni numéros de page « – 1 – », ni « Mesdames, Messieurs »
    .filter((ligne) => ligne && !/^– \d+ –$|^Mesdames, Messieurs/.test(ligne));
  const debut = lignes.findIndex((ligne) => /^expos[ée] des motifs/i.test(ligne));
  // Dans les budgets, chaque article a son propre exposé : il n'explique pas le texte entier.
  if (debut >= 0 && lignes.slice(0, debut).some((ligne) => /^Article /i.test(ligne)))
    return { expose: [], articles: [] };
  // Début du dispositif. Pas « TITRE Ier » : l'exposé cite souvent ses titres.
  const fin = lignes.findIndex(
    (ligne, i) => i > debut && /^Article (1|premier|unique)/i.test(ligne),
  );
  if (fin < 0) return { expose: debut < 0 ? [] : lignes.slice(debut + 1), articles: [] };
  if (debut < 0) return { expose: [], articles: lignes.slice(fin) };
  // Juste avant le premier article, le titre « PROPOSITION DE LOI » répété.
  const titre = /^(PROPOSITION|PROJET) DE LOI/.test(lignes[fin - 1]) ? 1 : 0;
  return { expose: lignes.slice(debut + 1, fin - titre), articles: lignes.slice(fin) };
}
