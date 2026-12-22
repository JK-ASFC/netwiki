// Tests unitaires de l'application (sans interface). Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { parseFrontmatter, stringifyFrontmatter } from '../../src/js/frontmatter.js';
import { creerAdaptation, lireDomaine, lireReseau } from '../../src/js/exemples.js';
import { fiabilite } from '../../src/js/fiabilite.js';

const require = createRequire(import.meta.url);
const pack = require('../../main/pack.js');
const contenu = require('../../main/content.js');

test('en-tête : lecture, écriture et champs inconnus conservés', () => {
  const brut = '---\ntitle: "Kea : DHCP"\ntags: [dhcp, "a, b"]\nverifie: 2026-12-22\nversion_testee: Kea 3.0\nordre: 2\n---\n\n## Corps\n';
  const { data, body } = parseFrontmatter(brut);
  assert.equal(data.title, 'Kea : DHCP');
  assert.deepEqual(data.tags, ['dhcp', 'a, b']);
  assert.equal(data.verifie, '2026-12-22');
  assert.equal(data.ordre, 2);
  assert.deepEqual(parseFrontmatter(stringifyFrontmatter(data, body)), { data, body });
});

test('en-tête absent : corps inchangé', () => {
  assert.deepEqual(parseFrontmatter('# Titre\n---\ntexte'), { data: {}, body: '# Titre\n---\ntexte' });
});

test('exemples : domaines, LDAP, royaume Kerberos', () => {
  const f = creerAdaptation({ interne: 'ad.monsite.lan', public: 'monsite.net' });
  assert.equal(f('ssh srv-web-01.corp.exemple.fr'), 'ssh srv-web-01.ad.monsite.lan');
  assert.equal(f('https://www.exemple.fr/'), 'https://www.monsite.net/');
  assert.equal(f('--realm=CORP.EXEMPLE.FR'), '--realm=AD.MONSITE.LAN');
  assert.equal(f('ou=users,dc=corp,dc=exemple,dc=fr'), 'ou=users,dc=ad,dc=monsite,dc=lan');
  assert.equal(f('dc=exemple,dc=fr'), 'dc=monsite,dc=net');
  assert.equal(f('exemple.france.org exemple.fr-old exemple.com'), 'exemple.france.org exemple.fr-old exemple.com');
});

test('exemples : domaine interne seul, le domaine public reste', () => {
  const f = creerAdaptation({ interne: 'lab.home' });
  assert.equal(f('a.corp.exemple.fr b.exemple.fr'), 'a.lab.home b.exemple.fr');
});

test('exemples : réseau, sans toucher aux versions ni à 10.0.0.0/8', () => {
  const f = creerAdaptation({ reseau: '172.20.0.0/16' });
  assert.equal(f('10.0.20.5:443, 10.0.99.0/24.'), '172.20.20.5:443, 172.20.99.0/24.');
  assert.equal(f('10.0.0.0/16'), '172.20.0.0/16');
  assert.equal(f('10.0.0.0/8 110.0.1.2 10.0.17763.1 10.0.1.2.3 192.168.1.1'), '10.0.0.0/8 110.0.1.2 10.0.17763.1 10.0.1.2.3 192.168.1.1');
  assert.equal(f('zone "20.0.10.in-addr.arpa"'), 'zone "20.20.172.in-addr.arpa"');
});

test('exemples : saisies vides ou invalides ignorées', () => {
  assert.equal(creerAdaptation({}), null);
  assert.equal(creerAdaptation({ interne: '<script>' }), null);
  assert.equal(lireDomaine('Corp.MonSite.fr '), 'corp.monsite.fr');
  for (const v of ['monsite', 'a..b', '-a.fr', 'a b.fr', '"; rm -rf /.fr']) assert.equal(lireDomaine(v), null, v);
  assert.equal(lireReseau('192.168.x.x'), '192.168');
  for (const v of ['300.1.0.0', 'abc', '0.1', '10']) assert.equal(lireReseau(v), null, v);
});

test('fiabilité : vérifié, ancien, absent, date invalide ou future, source sûre', () => {
  const t = Date.UTC(2026, 11, 22);
  const r = fiabilite({ verifie: '2026-12-01', version_testee: 'Kea 3.0', source: 'https://kea.readthedocs.io/' }, t);
  assert.equal(r.etat, 'verifie');
  assert.equal(r.source, 'https://kea.readthedocs.io/');
  assert.equal(fiabilite({ verifie: '2025-06-01' }, t).etat, 'ancien');
  for (const v of [undefined, '', 'oui', '2026-02-31', '2027-05-01']) assert.equal(fiabilite({ verifie: v }, t).etat, 'non-verifie', String(v));
  assert.equal(fiabilite({ source: 'javascript:alert(1)' }, t).source, '');
});

test('paquet de contenu : aller-retour, altération et absence de signature refusées', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nw-pack-'));
  try {
    fs.mkdirSync(path.join(dir, 'cat'));
    fs.writeFileSync(path.join(dir, 'cat', 'a.md'), '---\ntitle: A\n---\nok');
    const { buffer: buf } = await pack.buildPack(dir, { appVersion: '1.0.0' });
    const lu = pack.readPack(Buffer.from(buf));
    assert.equal(lu.signed, false);
    assert.equal(lu.files.get('cat/a.md').toString(), '---\ntitle: A\n---\nok');
    assert.throws(() => pack.readPack(Buffer.from(buf), { requireSignature: true }), /non signé/);
    // Signé par une autre clé que celle de JK-ASFC
    const { privateKey } = crypto.generateKeyPairSync('ed25519');
    const { buffer: autre } = await pack.buildPack(dir, { appVersion: '1.0.0', privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }) });
    assert.throws(() => pack.readPack(Buffer.from(autre), { requireSignature: true }), /Signature invalide/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('paquet de contenu : chemins dangereux refusés', () => {
  for (const p of ['../a.md', '/etc/a.md', 'C:/a.md', 'a\\b.md', '.git/a.md', 'a/../../b.md', 'a.exe', 'a/b.png', 'a\0.md']) assert.equal(pack.isAllowedPath(p), false, p);
  for (const p of ['a.md', 'x/_folder.json', 'x/_assets/i.png']) assert.equal(pack.isAllowedPath(p), true, p);
  const payload = zlib.gzipSync(JSON.stringify({ files: { '../../evil.md': Buffer.from('x').toString('base64') } }));
  assert.throws(() => pack.readPack(Buffer.from(JSON.stringify({ format: 'netwiki-pack', version: 1, payload: payload.toString('base64') }))), /Chemin refusé/);
});

test('comparaison des versions de contenu', () => {
  assert.ok(contenu.compareVersions('2026.12.22.1559', '2026.12.9.2359') > 0);
  assert.equal(Math.sign(contenu.compareVersions('1.2', '1.2.0')), 0);
});
