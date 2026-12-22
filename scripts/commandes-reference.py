#!/usr/bin/env python3
"""Construit docs/catalogue/commandes-options.json : options longues réelles des outils cités dans le wiki.

  python3 scripts/commandes-reference.py [--cache DOSSIER]     (Ubuntu ou Debian, réseau requis, node)

Sources (docs/catalogue/commandes-sources.json) : pages de manuel, complétions et binaires des paquets apt,
sources Go (proxy.golang.org), paquets PyPI et npm. Rien n'est installé ni exécuté : les archives sont seulement lues.
1. options déclarées par chaque outil ; 2. options citées dans le wiki et retrouvées telles quelles dans ses fichiers.
Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
"""
import collections, glob, gzip, json, os, re, subprocess, sys, tarfile, tempfile, urllib.request, zipfile
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CATALOGUE = os.path.join(RACINE, 'docs', 'catalogue')
CACHE = os.path.abspath(sys.argv[sys.argv.index('--cache') + 1]) if '--cache' in sys.argv else os.path.join(tempfile.gettempdir(), 'netwiki-commandes')
MAX_BINAIRE = 200_000_000

OPTION = re.compile(r'(?<![\w-])--([A-Za-z0-9][\w.-]*)')
OPTION_BIN = re.compile(rb'(?<![\w-])--([A-Za-z0-9][\w-]{1,48})')
GO_APPEL = re.compile(r'(?:VarPF?|Var|Flag|BoolP?|StringP?|IntP?|Duration|String(?:Slice|Array)P?|Flags?\(\)\.\w+|Name:|Uint\w*|Float\w*)\s*\(?(?:&?[\w.\[\]()]+,\s*)?"([a-z0-9][\w.-]{1,50})[",]')
NOM = re.compile(r'^[A-Za-z0-9][\w.-]{0,48}$')


def lire_url(url):
    return urllib.request.urlopen(url, timeout=40).read()


def telecharger(source):
    """Télécharge une source dans le cache ; renvoie (type, nom, dossier, version) ou None."""
    typ, nom = source
    d = os.path.join(CACHE, typ, nom.replace('/', '_'))
    if os.path.exists(os.path.join(d, 'VERSION')):
        return typ, nom, d, open(os.path.join(d, 'VERSION')).read()
    os.makedirs(d, exist_ok=True)
    try:
        if typ == 'apt':
            subprocess.run(['apt-get', 'download', '-qq', nom], cwd=d, check=True, capture_output=True, timeout=120)
            version = os.path.basename(glob.glob(d + '/*.deb')[0]).split('_')[1].replace('%3a', ':')
        elif typ == 'go':
            module, _, voulue = nom.partition('@')
            esc = re.sub('[A-Z]', lambda m: '!' + m.group().lower(), module)
            version = voulue or json.loads(lire_url(f'https://proxy.golang.org/{esc}/@latest'))['Version']
            open(os.path.join(d, 'module.zip'), 'wb').write(lire_url(f'https://proxy.golang.org/{esc}/@v/{version}.zip'))
        elif typ == 'pypi':
            j = json.loads(lire_url(f'https://pypi.org/pypi/{nom}/json'))
            version, urls = j['info']['version'], j['urls']
            roues = [u for u in urls if u['filename'].endswith('.whl') and ('none-any' in u['filename'] or ('manylinux' in u['filename'] and 'x86_64' in u['filename']))]
            u = min(roues or [u for u in urls if u['packagetype'] == 'sdist'], key=lambda u: u['size'])
            open(os.path.join(d, u['filename']), 'wb').write(lire_url(u['url']))
        else:
            j = json.loads(lire_url('https://registry.npmjs.org/' + nom.replace('/', '%2f') + '/latest'))
            version = j['version']
            open(os.path.join(d, 'paquet.tgz'), 'wb').write(lire_url(j['dist']['tarball']))
        open(os.path.join(d, 'VERSION'), 'w').write(version)
        return typ, nom, d, version
    except Exception as e:
        print(f'  source indisponible : {typ} {nom} ({type(e).__name__})', file=sys.stderr)


def fichiers(typ, d):
    """Parcourt le contenu des archives sans les extraire : (chemin, octets)."""
    for f in glob.glob(d + '/*'):
        if f.endswith('.deb'):
            p = subprocess.Popen(['dpkg-deb', '--fsys-tarfile', f], stdout=subprocess.PIPE)
            t = tarfile.open(fileobj=p.stdout, mode='r|')
        elif f.endswith(('.zip', '.whl')):
            with zipfile.ZipFile(f) as z:
                for i in z.infolist():
                    if i.file_size < MAX_BINAIRE and not i.is_dir():
                        yield i.filename, z.read(i)
            continue
        elif f.endswith(('.tgz', '.gz')):
            t = tarfile.open(f)
        else:
            continue
        for i in t:
            if i.issym() and '/man/man' in i.name:
                yield i.name, b'.so ' + os.path.basename(i.linkname).encode()  # page de manuel alias
            elif i.isfile() and i.size < MAX_BINAIRE and '/locale/' not in i.name:
                yield i.name, t.extractfile(i).read()


def manuel(octets, chemin):
    t = (gzip.decompress(octets) if chemin.endswith('.gz') else octets).decode('utf8', 'ignore')
    t = t.replace('\\-', '-').replace('\\&', '').replace('\\%', '')
    t = re.sub(r'\\f\[\w*\]|\\f\(\w\w|\\f\w|\\s[-+]?\d', '', t)
    t = re.sub(r'\bFl Fl (\S+)', r'--\1', re.sub(r'\bFl -(\w)', r'--\1', t))
    return re.sub(r'--no\[-\](\S+)', r'--no-\1', re.sub(r'--\[no-?\](\S+)', r'--\1 --no-\1', t))


def analyser(tache):
    """Options déclarées par la source, puis options citées retrouvées dans ses fichiers (second passage)."""
    (typ, nom, d, _version), outils, citees = tache
    declare = collections.defaultdict(set)
    trouve = collections.defaultdict(set)
    pages = {}
    motifs = {}
    for t, os_ in citees.items():
        for o in os_:
            b = re.escape(o.encode())
            m = rb'(?:--|["\'\0:\[|!`])' + b + rb'(?:["\'\0=\]|:,!\s*?`]|$)'
            if '-' in o:
                m += rb'|["\'\0]' + re.escape(o.replace('-', '_').encode()) + rb'["\'\0*?]'
                if typ == 'npm':
                    m += rb'|\b' + re.sub(r'-(\w)', lambda x: x.group(1).upper(), o).encode() + rb'\b'
            if typ == 'pypi' and len(o) > 5:
                m += rb'|(?<=[a-z])' + b  # binaires Rust (uv, ruff, py-spy) : chaînes collées, sans séparateur
            motifs[t, o] = re.compile(m)
    for chemin, b in fichiers(typ, d):
        base = os.path.basename(chemin)
        if citees and not base.endswith(('.png', '.gz', '.woff2', '.svg')):
            for (t, o), m in motifs.items():
                if o not in trouve[t] and m.search(b):
                    trouve[t].add(o)
            continue
        opts = set()
        cibles = outils
        if typ == 'apt':
            if '/man/man' in chemin:
                page = re.sub(r'\.\d\w*(\.gz)?$', '', base)
                pages[page] = manuel(b, chemin) if b[:4] != b'.so ' else b.decode()
            elif 'completion' in chemin:
                opts = set(OPTION.findall(b.decode('utf8', 'ignore')))
            elif '/bin/' in chemin or '/sbin/' in chemin:
                cibles = [t for t in outils if t == base]
                opts = {x.decode() for x in OPTION_BIN.findall(b)} if cibles else set()
        elif typ == 'go':
            t = b.decode('utf8', 'ignore')
            if chemin.endswith('.go') and not chemin.endswith('_test.go') and '/vendor/' not in chemin:
                opts = set(GO_APPEL.findall(t)) | set(OPTION.findall(t))
            elif chemin.endswith(('.md', '.1', '.rst')):
                opts = set(OPTION.findall(t))
        elif '/tests/' not in chemin:
            opts = {x.decode() for x in OPTION_BIN.findall(b)}
        for t in cibles:
            declare[t] |= {o for o in (x.rstrip('.-') for x in opts) if NOM.match(o)}
    for page, texte in pages.items():
        for t in outils:
            if page == t or page.startswith((t + '-', t + '_')) or len(outils) == 1:
                alias = re.match(r'\s*\.so (?:\S*/)?(\S+?)\.\d\w*(\.gz)?\s*$', texte)
                declare[t] |= {o for o in (x.rstrip('.-') for x in OPTION.findall(pages.get(alias.group(1), '') if alias else texte)) if NOM.match(o)}
    return dict(declare), dict(trouve)


def main():
    sources = json.load(open(os.path.join(CATALOGUE, 'commandes-sources.json'), encoding='utf8'))['outils']
    par_source = collections.defaultdict(list)
    for outil, s in sources.items():
        for x in s:
            typ, nom = x.split(':', 1)
            par_source[typ, nom].append(outil)
    with ThreadPoolExecutor(10) as ex:
        prets = {r[:2]: r for r in ex.map(telecharger, par_source) if r}
    options = collections.defaultdict(set)

    def ecrire():
        lignes = []
        for t in sorted(options):
            if len(options[t]) >= 5:
                src = ' + '.join(f'{n.partition("@")[0]} {prets[ty, n][3]}' for ty, n in (x.split(':', 1) for x in sources[t]) if (ty, n) in prets)
                lignes.append(json.dumps(t) + ': ' + json.dumps({'source': src, 'options': ' '.join(sorted(options[t]))}, ensure_ascii=False))
        with open(os.path.join(CATALOGUE, 'commandes-options.json'), 'w', encoding='utf8') as f:
            f.write('{\n"_": "Généré par scripts/commandes-reference.py : ne pas modifier à la main.",\n"outils": {\n' + ',\n'.join(lignes) + '\n}\n}\n')
        return len(lignes)

    with ProcessPoolExecutor(min(6, os.cpu_count() or 2)) as ex:
        for declare, _ in ex.map(analyser, [(prets[k], o, {}) for k, o in par_source.items() if k in prets]):
            for t, o in declare.items():
                options[t] |= o
        ecrire()
        ecarts = json.loads(subprocess.check_output(['node', 'scripts/commandes.mjs', '--json'], cwd=RACINE, text=True))
        citees = collections.defaultdict(set)
        for e in ecarts:
            citees[e['outil']].add(e['option'])
        taches = [(prets[k], o, {t: citees[t] for t in o if t in citees}) for k, o in par_source.items() if k in prets and any(t in citees for t in o)]
        for _, trouve in ex.map(analyser, taches):
            for t, o in trouve.items():
                options[t] |= o
    n = ecrire()
    print(f'{n} outils, {sum(map(len, options.values()))} options, {len(prets)}/{len(par_source)} sources.')


if __name__ == '__main__':
    main()
