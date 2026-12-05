// Copie les données des API dans public/ ; si une API ne répond pas, la copie précédente est gardée.
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  apiCommunes,
  apiDeputes,
  apiLois,
  archiveAgenda,
  archiveDossiers,
  archiveNoms,
} from './src/app/api.ts';
import { exposeDesMotifs } from './src/app/tous/expose.ts';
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
  const telecharger = async (url) => {
    const reponse = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    return reponse;
  };
  const lire = async (url, ...types) => {
    const archive = join(dossier, `${types[0]}.zip`);
    await writeFile(archive, await (await telecharger(url)).bytes());
    execFileSync('unzip', ['-q', archive, ...types.map((t) => `json/${t}/*`), '-d', dossier]);
    return Promise.all(
      types.map(async (type) => {
        const fichiers = await readdir(join(dossier, 'json', type));
        return Promise.all(
          fichiers.map(
            async (f) => JSON.parse(await readFile(join(dossier, 'json', type, f)))[type],
          ),
        );
      }),
    );
  };
  const [dossiers] = await lire(archiveDossiers, 'dossierParlementaire');
  const [reunions] = await lire(archiveAgenda, 'reunion');
  const [acteurs, organes] = await lire(archiveNoms, 'acteur', 'organe');
  const noms = new Map([
    ...acteurs.map(({ uid, etatCivil: { ident } }) => [
      uid['#text'],
      `${ident.prenom} ${ident.nom}`,
    ]),
    ...organes.map(({ uid, libelle }) => [uid, libelle]),
  ]);
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const textes = [];
  const articles = new Map();
  for (const { depot, ...texte } of textesOuverts(dossiers, reunions, noms, aujourdhui)) {
    let contenu = { expose: [], articles: [] };
    try {
      const page = `https://www.assemblee-nationale.fr/dyn/opendata/${depot}.html`;
      if (depot) contenu = exposeDesMotifs(await (await telecharger(page)).text());
    } catch (erreur) {
      console.warn(`${depot} : sans exposé des motifs (${erreur.message})`);
    }
    textes.push({ ...texte, expose: contenu.expose });
    // Les articles sont lourds : un fichier par texte, lu seulement par la page détail.
    if (contenu.articles.length) articles.set(texte.origine.split('/').pop(), contenu.articles);
  }
  await rm('public/articles', { recursive: true, force: true });
  await mkdir('public/articles');
  for (const [nom, lignes] of articles) {
    await writeFile(`public/articles/${nom}.json`, JSON.stringify(lignes));
  }
  // La liste peut être vide : l'Assemblée ne siège pas toute l'année.
  await enregistrer('public/textes.json', textes);
} catch (erreur) {
  console.warn(`public/textes.json : copie précédente gardée (${erreur.message})`);
} finally {
  await rm(dossier, { recursive: true });
}
