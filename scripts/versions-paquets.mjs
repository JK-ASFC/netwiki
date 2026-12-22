// Dernière version stable d'un service d'après un index de paquets officiel (champ « paquet » de suivi.json).
//   nix:attribut            index nixpkgs (distribution unstable)     ubuntu:source   sources Ubuntu en développement
//   pypi: npm: gem:         registres Python, Node.js, Ruby           packagist:      vendor/paquet
//   maven:groupe:artefact   Maven Central                             nuget:          paquet .NET
//   go:chemin/du/module     proxy des modules Go
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import zlib from 'node:zlib';

const PRE = /(alpha|beta|preview|nightly|snapshot|canary|[-._]?rc[-._]?\d*|[-.](?:m|b|a|pre|dev|ea|cr)[-.]?\d*)(?![a-z])/i;

/** Version sans marque de préversion (« 3.0.0-rc1 », « 6.2.0-M1 », « 5.0.0-alpha8 »). */
export const stable = (v) => /\d/.test(v) && !PRE.test(v);

/** Compare deux versions « v1.2.10 », « release_3_2_7 », « V_9_9_P1 » (> 0 si a > b). */
export function cmp(a, b) {
  const pa = String(a).match(/\d+/g)?.map(Number) || [];
  const pb = String(b).match(/\d+/g)?.map(Number) || [];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

/** Version amont d'un paquet Debian/Ubuntu : « 1:2.15.0+ds1-2ubuntu1 » → « 2.15.0 ». */
export const amont = (v) => v.replace(/^\d+:/, '').replace(/-[^-]*$/, '').replace(/[+~](?:ds|dfsg|really|git|repack|~).*$/i, '');

async function lire(url, type = 'json') {
  for (let essai = 0; ; essai++) {
    const r = await fetch(url, { headers: { 'User-Agent': 'NetWiki-veille', 'Accept-Encoding': 'identity' }, signal: AbortSignal.timeout(60000) });
    if ((r.status === 429 || r.status >= 500) && essai < 3) {
      await r.body?.cancel();
      await new Promise((ok) => setTimeout(ok, 1500 * 2 ** essai));
      continue;
    }
    if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}`);
    return type === 'octets' ? Buffer.from(await r.arrayBuffer()) : type === 'texte' ? r.text() : r.json();
  }
}

// Index complets : téléchargés une seule fois, au premier service qui en a besoin.
const une = (f) => {
  let p;
  return () => (p ||= f());
};
const nix = une(async () => {
  const brut = await lire('https://channels.nixos.org/nixos-unstable/packages.json.br', 'octets');
  // Déjà décompressé si le serveur annonce « Content-Encoding: br »
  return JSON.parse(brut[0] === 0x7b ? brut : zlib.brotliDecompressSync(brut)).packages;
});
const ubuntu = une(async () => {
  const index = new Map();
  for (const depot of ['main', 'universe']) {
    const texte = zlib.gunzipSync(await lire(`https://archive.ubuntu.com/ubuntu/dists/devel/${depot}/source/Sources.gz`, 'octets')).toString('utf8');
    for (const m of texte.matchAll(/^Package: (.+)\n(?:.+\n)*?Version: (.+)$/gm)) if (!index.has(m[1]) || cmp(m[2], index.get(m[1])) > 0) index.set(m[1], m[2]);
  }
  return index;
});

const SOURCES = {
  async nix(n) {
    const p = (await nix())[n];
    if (!p) throw new Error(`absent de nixpkgs (${n})`);
    return { version: p.version, url: [].concat(p.meta?.changelog || p.meta?.homepage || [])[0] };
  },
  async ubuntu(n) {
    const v = (await ubuntu()).get(n);
    if (!v) throw new Error(`absent d'Ubuntu (${n})`);
    return { version: amont(v), url: `https://launchpad.net/ubuntu/+source/${n}` };
  },
  async pypi(n) {
    const { info, urls } = await lire(`https://pypi.org/pypi/${n}/json`);
    return { version: info.version, date: urls?.[0]?.upload_time?.slice(0, 10), url: `https://pypi.org/project/${n}/` };
  },
  async npm(n) {
    return { version: (await lire(`https://registry.npmjs.org/${n.replace('/', '%2f')}/latest`)).version, url: `https://www.npmjs.com/package/${n}` };
  },
  async gem(n) {
    const j = await lire(`https://rubygems.org/api/v1/gems/${n}.json`);
    return { version: j.version, date: j.version_created_at?.slice(0, 10), url: `https://rubygems.org/gems/${n}` };
  },
  async packagist(n) {
    const v = (await lire(`https://repo.packagist.org/p2/${n}.json`)).packages[n].find((x) => stable(x.version));
    if (!v) throw new Error(`aucune version stable (${n})`);
    return { version: v.version, date: v.time?.slice(0, 10), url: `https://packagist.org/packages/${n}` };
  },
  async maven(n) {
    const [groupe, artefact] = n.split(':');
    const xml = await lire(`https://repo1.maven.org/maven2/${groupe.replaceAll('.', '/')}/${artefact}/maven-metadata.xml`, 'texte');
    const version = [...xml.matchAll(/<version>([^<]+)</g)].map((m) => m[1]).filter(stable).sort(cmp).at(-1);
    if (!version) throw new Error(`aucune version stable (${n})`);
    return { version, url: `https://central.sonatype.com/artifact/${groupe}/${artefact}/${version}` };
  },
  async nuget(n) {
    const version = (await lire(`https://api.nuget.org/v3-flatcontainer/${n.toLowerCase()}/index.json`)).versions.filter((v) => !v.includes('-')).at(-1);
    return { version, url: `https://www.nuget.org/packages/${n}` };
  },
  async go(n) {
    const j = await lire(`https://proxy.golang.org/${n.replace(/[A-Z]/g, (c) => '!' + c.toLowerCase())}/@latest`);
    return { version: j.Version, date: j.Time?.slice(0, 10), url: `https://pkg.go.dev/${n}` };
  },
};

/** @returns {Promise<{version: string, date: string, url: string}>} */
export async function depuisPaquet(paquet) {
  const i = paquet.indexOf(':');
  const source = SOURCES[paquet.slice(0, i)];
  if (!source) throw new Error(`source inconnue (${paquet})`);
  const r = await source(paquet.slice(i + 1));
  if (!r.version) throw new Error(`version absente (${paquet})`);
  return { version: r.version, date: r.date || '', url: r.url || '' };
}

/** Registres tenus par l'éditeur lui-même : préférés aux étiquettes GitHub (dépôts à plusieurs paquets). */
export const registre = (paquet) => /^(pypi|npm|gem|packagist|maven|nuget|go):/.test(paquet || '');
