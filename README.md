# Contacte ton député

Choisis un texte de loi en discussion et écris aux députés de ton département pour le soutenir ou le contester.

Données : [Députés actifs de l'Assemblée nationale](https://www.data.gouv.fr/datasets/5fc8b732d30fbf1ed6648aab) et [Lois et projets de loi expliqués](https://www.data.gouv.fr/datasets/lois-et-projets-de-loi-expliques-contenu-arguments-pour-et-contre-avancement-au-parlement) (Hémicycle), via l'API Tabular de data.gouv.fr ; communes via [geo.api.gouv.fr](https://geo.api.gouv.fr/decoupage-administratif).

Si une API ne répond pas, le site lit les copies de `public/*.json`. Elles sont mises à jour par `npm start` et `npm run build`, ou avec `node enregistrer.mjs`.

```bash
npm install
npm start   # http://localhost:4200
npm test
```
