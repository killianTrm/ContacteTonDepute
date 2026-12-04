// Copie les données des API dans public/ ; si une API ne répond pas, la copie précédente est gardée.
import { writeFile } from 'node:fs/promises';
import { apiCommunes, apiDeputes, apiLois } from './src/app/api.ts';

for (const [fichier, api] of [
  ['public/lois.json', apiLois],
  ['public/deputes.json', apiDeputes],
  ['public/communes.json', apiCommunes],
]) {
  try {
    const data = [];
    for (let url = api; url;) {
      const reponse = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      const page = await reponse.json();
      // L'API des communes renvoie directement le tableau, en une seule page.
      data.push(...(page.data ?? page));
      url = page.links?.next;
    }
    if (!data.length) throw new Error('réponse vide');
    await writeFile(
      fichier,
      `{"data":[\n${data.map((ligne) => JSON.stringify(ligne)).join(',\n')}\n]}\n`,
    );
    console.log(`${fichier} : ${data.length} lignes enregistrées`);
  } catch (erreur) {
    console.warn(`${fichier} : copie précédente gardée (${erreur.message})`);
  }
}
