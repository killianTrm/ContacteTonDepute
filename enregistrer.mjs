// Copie les données des API dans public/ ; si une API ne répond pas, la copie précédente est gardée.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apiCommunes, apiDeputes, apiLois, archiveAgenda, archiveDossiers } from './src/app/api.ts';
import { textesOuverts } from './src/app/tous/selection.ts';

const enregistrer = async (fichier, data) => {
  await writeFile(
    fichier,
    `{"data":[\n${data.map((ligne) => JSON.stringify(ligne)).join(',\n')}\n]}\n`,
  );
  console.log(`${fichier} : ${data.length} lignes enregistrées`);
};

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
    await enregistrer(fichier, data);
  } catch (erreur) {
    console.warn(`${fichier} : copie précédente gardée (${erreur.message})`);
  }
}

// L'Assemblée ne publie que des archives ZIP, trop lourdes pour le navigateur.
const dossier = await mkdtemp(join(tmpdir(), 'assemblee-'));
try {
  const lire = async (url, type) => {
    const reponse = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    const archive = join(dossier, `${type}.zip`);
    await writeFile(archive, await reponse.bytes());
    execFileSync('unzip', ['-q', archive, `json/${type}/*`, '-d', dossier]);
    const fichiers = await readdir(join(dossier, 'json', type));
    return Promise.all(
      fichiers.map(async (f) => JSON.parse(await readFile(join(dossier, 'json', type, f)))[type]),
    );
  };
  const dossiers = await lire(archiveDossiers, 'dossierParlementaire');
  const reunions = await lire(archiveAgenda, 'reunion');
  const aujourdhui = new Date().toISOString().slice(0, 10);
  // La liste peut être vide : l'Assemblée ne siège pas toute l'année.
  await enregistrer('public/textes.json', textesOuverts(dossiers, reunions, aujourdhui));
} catch (erreur) {
  console.warn(`public/textes.json : copie précédente gardée (${erreur.message})`);
} finally {
  await rm(dossier, { recursive: true });
}
