import { exposeDesMotifs } from './expose';

describe('exposeDesMotifs', () => {
  const long = 'Le logement est devenu la première dépense des ménages dans notre pays';

  it('garde le début de l’exposé, sans les notes ni les articles', () => {
    const html = `<style>p{}</style><p>N° 1</p><p>EXPOSÉ DES MOTIFS</p><p>Mesdames, Messieurs,</p>
      <p><span>${long}</span>&#xa0;([1]), selon l&#8217;Insee.</p>
      <p>Article 1er</p><p>${long}, dit la loi.</p>`;
    expect(exposeDesMotifs(html)).toEqual([`${long}, selon l’Insee.`]);
  });

  it('ne rend rien sans exposé', () => {
    expect(exposeDesMotifs(`<p>Article 1er</p><p>${long}</p>`)).toEqual([]);
  });
});
