// Aussi lu par enregistrer.mjs : pas d'import Angular ici.
const API = 'https://tabular-api.data.gouv.fr/api/resources';

/** « Lois et projets de loi expliqués » (Hémicycle) */
export const apiLois = `${API}/cc725dd6-8fe7-4b01-83f1-00b6a397939d/data/?columns=titre,resume,ou_en_est_le_texte,mis_a_jour,page,sources&mis_a_jour__sort=desc&page_size=200`;

/** « Députés actifs de l'Assemblée nationale » */
export const apiDeputes = `${API}/092bd7bb-1543-405b-b53c-932ebb49bb8e/data/?columns=id,nom,prenom,groupe,departementNom,departementCode,circo,mail&page_size=200`;

/** Communes, avec leur département et leur région (API Découpage administratif) */
export const apiCommunes =
  'https://geo.api.gouv.fr/communes?fields=nom,codesPostaux,departement,region';

const ASSEMBLEE = 'https://data.assemblee-nationale.fr/static/openData/repository/17';

/** Dossiers législatifs et agenda de l'Assemblée nationale (17e législature) */
export const archiveDossiers = `${ASSEMBLEE}/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip`;
export const archiveAgenda = `${ASSEMBLEE}/vp/reunions/Agenda.json.zip`;
