import type { Contact } from '../formulaire/contact';

/** Lien qui ouvre un mail prérempli, en faveur du texte ou contre lui. */
export function lienMail(adresse: string, soutien: boolean, sujet: string, contact: Contact) {
  const lieu = `${contact.commune()?.nom} (${contact.codePostal()})`;
  const objet = `${soutien ? 'Soutien' : 'Opposition'} au texte « ${sujet} »`;
  const avis = soutien
    ? 'Je soutiens ce texte. Je vous invite à le défendre lors des prochains débats et à voter en sa faveur.'
    : 'Je suis opposé(e) à ce texte. Je vous invite à le contester lors des prochains débats et à voter contre.';
  const corps = `Madame, Monsieur le Député,

Habitant(e) de ${lieu}, je vous écris au sujet du texte « ${sujet} ».

${avis}

Pourriez-vous m’indiquer votre position et les raisons qui la motivent ?

Je vous prie d’agréer, Madame, Monsieur le Député, mes salutations respectueuses.

${contact.prenom().trim()} ${contact.nom().trim()}
${lieu}`;
  return mailto(adresse, objet, corps);
}

/** Lien qui ouvre un mail avec seulement l'introduction : la personne écrit la suite. */
export function lienMailLibre(adresse: string, sujet: string) {
  return mailto(
    adresse,
    `Texte « ${sujet} »`,
    `Bonjour,\n\nJe vous écris à propos du texte « ${sujet} ».\n\n`,
  );
}

function mailto(adresse: string, objet: string, corps: string) {
  return `mailto:${adresse}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps.replaceAll('\n', '\r\n'))}`;
}
