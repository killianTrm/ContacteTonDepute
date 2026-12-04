# Contacte ton député

Choisis un texte de loi en discussion et écris aux députés de ton département pour le soutenir ou le contester.

Données : [Députés actifs de l'Assemblée nationale](https://www.data.gouv.fr/datasets/5fc8b732d30fbf1ed6648aab) et [Lois et projets de loi expliqués](https://www.data.gouv.fr/datasets/lois-et-projets-de-loi-expliques-contenu-arguments-pour-et-contre-avancement-au-parlement) (Hémicycle), via l'API Tabular de data.gouv.fr ; communes via [geo.api.gouv.fr](https://geo.api.gouv.fr/decoupage-administratif). `public/circonscriptions.json` (code commune, ou code postal à Paris → circonscriptions) est un fichier fixe, tiré de la [table du ministère de l'Intérieur](https://www.data.gouv.fr/datasets/circonscriptions-legislatives-table-de-correspondance-des-communes-et-des-cantons-pour-les-elections-legislatives-de-2012-et-sa-mise-a-jour-pour-les-elections-legislatives-2017).

Si une API ne répond pas, le site lit les copies de `public/` (`lois.json`, `deputes.json`, `communes.json`). Elles sont mises à jour par `npm start` et `npm run build`, ou avec `node enregistrer.mjs`.

La page « Tous les sujets » lit `public/textes.json` : les textes sur lesquels un député peut encore agir, d'après les [dossiers législatifs et l'agenda de l'Assemblée](https://data.assemblee-nationale.fr). Ce fichier est refait en même temps que les copies (la règle est dans `src/app/tous/selection.ts`).

```bash
npm install
npm start   # http://localhost:4200
npm test
```
