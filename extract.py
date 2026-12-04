"""Extrait les amendements adoptés de la 17e législature et les classe en 3 catégories.

Les avis ne figurent ni dans les amendements ni dans les scrutins : ils viennent des comptes
rendus de séance. Les amendements adoptés en commission ont donc des avis « inconnu ».
"""

import csv
import html
import json
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

BASE = 'https://data.assemblee-nationale.fr/static/openData/repository/17/'
SOURCES = {
    'amendements': 'loi/amendements_div_legis/Amendements.json.zip',
    'scrutins': 'loi/scrutins/Scrutins.json.zip',
    'deputes': 'amo/deputes_actifs_mandats_actifs_organes/AMO10_deputes_actifs_mandats_actifs_organes.json.zip',
    'dossiers': 'loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip',
    'comptes_rendus': 'vp/syceronbrut/syseron.xml.zip',
}
DATA, OUTPUT = Path('data'), Path('output')
NS = '{http://schemas.assemblee-nationale.fr/referentiel}'
GOUV, COM, FAIBLE = CATEGORIES = (
    "Contre l'avis du gouvernement",
    "Contre l'avis de la commission",
    'Adopté à faible participation',
)
FICHIERS = ('contre_gouvernement.csv', 'contre_commission.csv', 'faible_participation.csv')
INCONNU = 'inconnu'


def telecharger(chemin):
    """Ne re-télécharge que si le MD5 publié a changé depuis le dernier téléchargement."""
    cible = DATA / chemin.rsplit('/', 1)[1]
    temoin = cible.with_suffix('.md5')
    try:
        with urllib.request.urlopen(BASE + chemin + '.md5', timeout=60) as reponse:
            md5 = reponse.read().decode().strip()
        if cible.exists() and temoin.exists() and temoin.read_text() == md5:
            return cible
        print('Téléchargement de', cible.name, file=sys.stderr)
        partiel = cible.with_suffix('.part')
        with urllib.request.urlopen(BASE + chemin, timeout=60) as reponse, partiel.open('wb') as f:
            while bloc := reponse.read(1 << 20):
                f.write(bloc)
        zipfile.ZipFile(partiel).close()
        partiel.replace(cible)
        temoin.write_text(md5)
    except urllib.error.URLError as erreur:
        if not cible.exists():
            raise
        print(f'{cible.name} : {erreur}, copie locale utilisée', file=sys.stderr)
    return cible


def lire(archive, dossier=''):
    """Lit l'archive fichier par fichier, sans la décompresser sur le disque."""
    with zipfile.ZipFile(archive) as z:
        for nom in z.namelist():
            if dossier in nom and not nom.endswith('/'):
                yield nom, z.read(nom)


def texte_brut(contenu):
    sans_balises = re.sub(r'<[^>]+>', ' ', contenu if isinstance(contenu, str) else '')
    return re.sub(r'\s+', ' ', html.unescape(sans_balises)).strip()


def valeur(champ):
    """Les champs vides valent {'@xsi:nil': 'true'}."""
    return champ if isinstance(champ, str) else ''


# --- Avis, d'après les comptes rendus ---------------------------------------------------------

AVIS = re.compile(
    r'(?P<neg>\b(?:pas|ni)\b[^.;]{0,25}\bfavorables?\b)'
    r'|(?:\bavis\b[^.;]{0,60}?|\b(?:suis|sommes|serais?|reste|donc)\b[^.;]{0,25}?|^\W*)'
    r'\b(?P<avis>défavorable|favorable)s?\b',
    re.I,
)
RETRAIT = re.compile(r'\b(?:demandes? de retrait|retirer|(?:demande|suggère|propose)[^.]{0,20}\bretrait)\b', re.I)


def avis_phrase(phrase):
    if m := AVIS.search(phrase):
        return 'Défavorable' if m['neg'] or m['avis'].lower() == 'défavorable' else 'Favorable'
    if re.search(r'\bsagesse\b', phrase, re.I):
        return 'Sagesse'
    return 'Demande de retrait' if RETRAIT.search(phrase) else None


def avis_oral(texte, numero, avis_rapporteur=None):
    """Avis exprimé à l'oral ; en discussion commune, celui de la phrase citant l'amendement."""
    phrases = [p for p in re.split(r'(?<=[.!?;…])\s*', texte) if p]
    if avis_rapporteur and any(re.match(r'\W*(même avis|idem|avis identique)\b', p, re.I) for p in phrases):
        return avis_rapporteur
    trouves = [(p, a) for p in phrases if (a := avis_phrase(p))]
    avis = {a for _, a in trouves}
    if avis == {'Demande de retrait', 'Défavorable'}:
        return 'Défavorable'
    if len(avis) > 1:
        avis = {a for p, a in trouves if re.search(rf'\b{numero}\b', p)}
    return avis.pop() if len(avis) == 1 else INCONNU


def avis_commission(texte, avis_rapporteur):
    """« À titre personnel », le rapporteur ne donne pas l'avis de la commission."""
    if 'titre personnel' not in texte:
        return avis_rapporteur
    positions = re.findall(
        r'\b(adopté|accepté|repoussé|rejeté)e?s? par (?:la|notre) commission'
        r'|\bcommission\b[^.;]{0,50}?\b(adopté|accepté|repoussé|rejeté|défavorable|favorable)',
        texte,
    )
    avis = {'Favorable' if a + b in ('adopté', 'accepté', 'favorable') else 'Défavorable' for a, b in positions}
    return avis.pop() if len(avis) == 1 else INCONNU


def avis_resultat(phrase):
    """« (L’amendement no 1, repoussé par la commission et le gouvernement, est adopté.) »"""
    avis = {}
    for verbe, qui in re.findall(
        r'(accepté|repoussé)e?s? par ((?:la commission|le gouvernement)(?: et (?:par )?(?:la commission|le gouvernement))?)',
        phrase,
    ):
        for role in ('commission', 'gouvernement'):
            if role in qui:
                avis[role] = 'Favorable' if verbe == 'accepté' else 'Défavorable'
    return avis


def lire_avis(archive):
    """{(séance, numéro): [{'commission': avis, 'gouvernement': avis}]} des amendements adoptés."""
    resultat = defaultdict(list)
    for _, brut in lire(archive, 'compteRendu/'):
        racine = ET.fromstring(brut)
        seance = racine.findtext(NS + 'seanceRef')
        paroles, vote, presentes = {'commission': '', 'gouvernement': ''}, False, set()
        for p in racine.iter(NS + 'paragraphe'):
            noeud = p.find(NS + 'texte')
            texte = re.sub(r'\s+', ' ', ' '.join(noeud.itertext())).strip() if noeud is not None else ''
            # Un nouvel amendement présenté après un vote ouvre une nouvelle discussion.
            if (p.get('code_grammaire') or '').startswith('DISC_ARTICLES'):
                if vote:
                    paroles, vote, presentes = {'commission': '', 'gouvernement': ''}, False, set()
                presentes.update(re.findall(r'\d+', (p.get('adt') or '') + ' ' + texte))
            qualite = (p.findtext(f'.//{NS}qualite') or '').lower()
            if 'rapporteur' in qualite and 'pour avis' not in qualite:
                paroles['commission'] += ' ' + texte
            elif re.search(r'ministre|secrétaire d.état|garde des sceaux', qualite):
                paroles['gouvernement'] += ' ' + texte
            if not re.match(r'\(\s*(L’|Les |Le )(sous-)?amendement', texte):
                continue
            vote = True
            m = re.match(r'(.*?)\b(?:est|sont)(?: successivement)? adoptés?\b', texte)
            if not m or re.search(r'n’est pas|ne sont pas', m[1]):
                continue
            explicite = avis_resultat(m[1])
            for numero in re.findall(r'\b\d+\b', m[1]):
                # Sans présentation, les paroles en cours concernent un autre amendement.
                com, gouv = paroles.values() if numero in presentes else ('', '')
                rapporteur = avis_oral(com, numero)
                commission = explicite.get('commission') or avis_commission(com, rapporteur)
                gouvernement = explicite.get('gouvernement') or avis_oral(gouv, numero, rapporteur)
                resultat[seance, numero].append({'commission': commission, 'gouvernement': gouvernement})
    return resultat


# --- Scrutins ---------------------------------------------------------------------------------


def lire_scrutins(archive):
    """{(séance, numéro): [scrutin]} des scrutins publics ayant adopté un amendement."""
    scrutins = defaultdict(list)
    for _, brut in lire(archive):
        s = json.loads(brut)['scrutin']
        m = re.match(r"\W*(?:l.|les? )?(?:sous-)?amendements? n° ?(\d+)", s['titre'], re.I)
        if m and s['sort']['code'] == 'adopté':
            scrutins[s['seanceRef'], m[1]].append(s)
    return scrutins


def trouver_scrutin(scrutins, seance, numero, auteur):
    """Le nom de l'auteur départage deux textes débattus dans la même séance."""
    for s in scrutins.get((seance, numero), []):
        if auteur.lower() in s['titre'].replace('\xa0', ' ').lower():
            return s
    return None


# --- Extraction -------------------------------------------------------------------------------


def lire_adoptes(archive):
    for nom, brut in lire(archive):
        if 'Adopté'.encode() not in brut and b'Adopt\\u00e9' not in brut:
            continue
        a = json.loads(brut)['amendement']
        if a['cycleDeVie']['sort'] == 'Adopté':
            yield nom.split('/')[1], a


def extraire(archives):
    noms, groupes = {}, {}
    for nom, brut in lire(archives['deputes']):
        d = json.loads(brut)
        if 'acteur' in d:
            ident = d['acteur']['etatCivil']['ident']
            noms[Path(nom).stem] = f"{ident['prenom']} {ident['nom']}"
        elif 'organe' in d and d['organe'].get('codeType') == 'GP':
            groupes[Path(nom).stem] = d['organe']['libelle']
    titres = {
        Path(nom).stem: json.loads(brut)['dossierParlementaire']['titreDossier']['titre']
        for nom, brut in lire(archives['dossiers'], 'dossierParlementaire/')
    }
    scrutins, avis = lire_scrutins(archives['scrutins']), lire_avis(archives['comptes_rendus'])

    lignes, cles, identiques = [], Counter(), {}
    for dossier, a in lire_adoptes(archives['amendements']):
        auteur = a['signataires']['auteur']
        libelle = texte_brut(a['signataires']['libelle'])
        seance, numero = valeur(a['seanceDiscussionRef']), a['identification']['numeroOrdreDepot']
        premier = re.sub(r'^(M\.|Mme|le|la) ', '', re.split(r',| et ', libelle)[0].strip())
        scrutin = trouver_scrutin(scrutins, seance, numero, premier) if seance else None
        discussion = a['discussionIdentique'].get('idDiscussion')
        groupe_identique = (a['texteLegislatifRef'], seance, discussion) if seance and discussion else None
        if scrutin and groupe_identique and 'identique' in scrutin['titre']:
            identiques[groupe_identique] = scrutin
        cles[seance, numero] += 1
        resume = texte_brut(a['corps']['contenuAuteur']['exposeSommaire'])
        lignes.append({
            'uid': a['uid'],
            'numero': a['identification']['numeroLong'],
            'texte': titres.get(dossier, dossier),
            'date': valeur(a['cycleDeVie']['dateSort'])[:10],
            'auteur': 'Gouvernement' if auteur['typeAuteur'] == 'Gouvernement'
            else noms.get(valeur(auteur['acteurRef']), premier),
            'groupe': groupes.get(valeur(auteur['groupePolitiqueRef']), ''),
            'url': f"https://www.assemblee-nationale.fr/dyn/17/amendements/{a['uid']}",
            'resume': resume if len(resume) <= 300 else resume[:299] + '…',
            '_': (seance, numero, scrutin, groupe_identique),
        })

    for ligne in lignes:
        seance, numero, scrutin, groupe_identique = ligne.pop('_')
        scrutin = scrutin or identiques.get(groupe_identique)
        # Même numéro adopté deux fois dans la séance (deux textes) : on ne devine pas.
        trouves = avis.get((seance, numero), [])
        a = trouves[0] if len(trouves) == 1 and cles[seance, numero] == 1 else {}
        ligne['avis_gouvernement'] = a.get('gouvernement', INCONNU)
        ligne['avis_commission'] = a.get('commission', INCONNU)
        if ligne['auteur'] == 'Gouvernement':
            ligne['avis_gouvernement'] = 'Auteur'
        vote = scrutin['syntheseVote'] if scrutin else None
        votants, pour, contre = (
            (int(vote['nombreVotants']), int(vote['decompte']['pour']), int(vote['decompte']['contre']))
            if vote
            else ('', '', '')
        )
        ligne.update(votants=votants, pour=pour, contre=contre)
        criteres = (
            ligne['avis_gouvernement'] in ('Défavorable', 'Demande de retrait'),
            ligne['avis_commission'] == 'Défavorable',
            vote is not None and (votants < 50 or abs(pour - contre) <= 5),
        )
        ligne['categories'] = ' | '.join(c for c, ok in zip(CATEGORIES, criteres) if ok)
    return sorted(lignes, key=lambda l: (l['date'], l['uid']), reverse=True)


COLONNES = (
    'uid numero texte date auteur groupe avis_gouvernement avis_commission '
    'votants pour contre categories url resume'
).split()


def exporter(nom, lignes):
    with (OUTPUT / nom).open('w', newline='', encoding='utf-8') as f:
        ecrivain = csv.DictWriter(f, COLONNES)
        ecrivain.writeheader()
        ecrivain.writerows(lignes)


def main():
    DATA.mkdir(exist_ok=True)
    OUTPUT.mkdir(exist_ok=True)
    lignes = extraire({nom: telecharger(chemin) for nom, chemin in SOURCES.items()})
    exporter('adoptes.csv', lignes)
    print(f'{len(lignes)} amendements adoptés')
    par_texte = defaultdict(Counter)
    for categorie, fichier in zip(CATEGORIES, FICHIERS):
        choisis = [l for l in lignes if categorie in l['categories']]
        exporter(fichier, choisis)
        print(f'{len(choisis):6} {categorie}')
        for l in choisis:
            par_texte[l['texte']][categorie] += 1
    print('\nPar texte (gouvernement / commission / faible participation)')
    for texte, n in sorted(par_texte.items(), key=lambda t: -sum(t[1].values())):
        print(f'{n[GOUV]:5} {n[COM]:5} {n[FAIBLE]:5}  {texte}')

    temoin = next((l for l in lignes if l['uid'] == 'AMANR5L17PO838901B3210P1D1N001358'), None)
    if not temoin or GOUV not in temoin['categories'] or FAIBLE not in temoin['categories']:
        sys.exit(f'ÉCHEC de la validation I-1358 : {temoin}')
    print('\nValidation I-1358 : OK', temoin['votants'], temoin['pour'], temoin['contre'], temoin['categories'])


if __name__ == '__main__':
    main()
