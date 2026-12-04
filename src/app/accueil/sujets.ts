import { mailsGigaoctet, type Mail } from './mails-gigaoctet';

export const sujets: { nom: string; mails: Mail[] }[] = [
  { nom: 'Taxe gigaOctet', mails: mailsGigaoctet },
  { nom: 'Sujet 2', mails: [] },
  { nom: 'Sujet 3', mails: [] },
];
