import { exposeDesMotifs } from './expose';

describe('exposeDesMotifs', () => {
  const long = 'Le logement est devenu la première dépense des ménages dans notre pays';

  it('sépare l’exposé, sans les notes, des articles', () => {
    const html = `<style>p{}</style><p>N° 1</p><p>EXPOSÉ DES MOTIFS</p><p>Mesdames, Messieurs,</p>
      <p><span>${long}</span>&#xa0;([1]), selon l&#8217;Insee.</p><p>Court.</p><p>&#xa0;</p>
      <p>– 1 –</p><p>PROPOSITION DE LOI</p><p>Article 1er</p><p>${long}, dit la loi.</p>`;
    expect(exposeDesMotifs(html)).toEqual({
      expose: [`${long}, selon l’Insee.`, 'Court.'],
      articles: ['Article 1er', `${long}, dit la loi.`],
    });
  });

  it('garde les articles d’un texte sans exposé, venu du Sénat', () => {
    expect(exposeDesMotifs(`<p>N° 1</p><p>Article 1er</p><p>${long}</p>`)).toEqual({
      expose: [],
      articles: ['Article 1er', long],
    });
  });

  it('ne rend rien pour un budget, où chaque article a son exposé', () => {
    const html = `<p>Article 1er</p><p>Exposé des motifs</p><p>${long}</p>`;
    expect(exposeDesMotifs(html)).toEqual({ expose: [], articles: [] });
  });
});
