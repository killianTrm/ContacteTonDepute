interface Mail {
  objet: string;
  corps: string;
}

const mail = (objet: string, corps: string): Mail => ({
  objet,
  corps: `Madame, Monsieur le Député,

${corps}

Je vous prie d’agréer, Madame, Monsieur le Député, mes salutations respectueuses.

[Prénom Nom]
[Commune / Code postal]`,
});

/** Sans avis pour ou contre : ils conviennent à tous les sujets. Les crochets sont remplacés à l'envoi. */
export const mails: Mail[] = [
  mail(
    '[Sujet] : quelle est votre position ?',
    `Habitant(e) de [Commune / Code postal], je suis avec attention les débats sur le texte « [Sujet] ».

Pourriez-vous m’indiquer votre position sur ce texte et les raisons qui la motivent ?

Je vous remercie par avance de votre réponse.`,
  ),
  mail(
    '[Sujet] : quelles conséquences pour les habitants de [Commune] ?',
    `Résidant à [Commune / Code postal], je souhaite mieux comprendre les effets concrets du texte « [Sujet] » sur notre vie quotidienne.

Quelles conséquences en attendez-vous pour les habitants de votre circonscription ? Quels points vous semblent devoir être améliorés ?

Je vous remercie de l’attention que vous porterez à ces questions.`,
  ),
  mail(
    'Appel à votre vigilance : [Sujet]',
    `Domicilié(e) à [Commune / Code postal], je souhaite appeler votre attention sur le texte « [Sujet] ».

Je vous invite à veiller à l’équilibre de ce texte, à la clarté de ses règles et au respect des droits de chacun lors des discussions et des votes à venir.

Je serais heureux(se) de connaître votre analyse.`,
  ),
  mail(
    '[Sujet] : question d’un(e) habitant(e) de [Commune]',
    `Je vous écris de [Commune / Code postal] au sujet du texte « [Sujet] ».

Comptez-vous prendre part aux débats, déposer ou soutenir des amendements ? Si un vote a déjà eu lieu, pourriez-vous m’expliquer le vôtre ?

Je vous remercie par avance de ces précisions.`,
  ),
  mail(
    'Suivi du texte « [Sujet] »',
    `Citoyen(ne) de [Commune / Code postal], je m’intéresse au texte « [Sujet] » et à la suite de son parcours au Parlement.

Quelles sont, selon vous, les prochaines étapes, et quelles priorités souhaitez-vous y défendre ?

Je vous remercie de me tenir informé(e) de votre action sur ce sujet.`,
  ),
];
