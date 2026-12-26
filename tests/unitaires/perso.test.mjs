// Surlignages, versions, différences, liens entre services.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { creerRepere, retrouver } from '../../src/js/savoir/surlignage.js';
import { cycleDe, cyclesEntre, differences, etatCycle, resserrer, sectionsVersions, versionsCitees } from '../../src/js/savoir/versions.js';
import { graphe, voisins } from '../../src/js/savoir/liens.js';
import { lireProduit } from '../../scripts/fins-de-vie-lecture.mjs';

test('surlignage : le bon passage est retrouvé après une modification', () => {
  const t = 'Redémarrer le service. Vérifier. Puis redémarrer le service sur le second nœud.';
  const i = t.lastIndexOf('le service');
  const s = creerRepere(t, i, i + 10);
  assert.deepEqual(retrouver(t, s), [i, i + 10]);
  const neuf = 'Une phrase ajoutée avant. ' + t;
  assert.deepEqual(retrouver(neuf, s), [i + 26, i + 36]);
  assert.equal(retrouver('Autre texte', s), null);
});

const PG = lireProduit(`---
title: PostgreSQL
releasePolicyLink: https://www.postgresql.org/support/versioning/
changelogTemplate: https://www.postgresql.org/docs/release/__LATEST__/
auto:
  methods:
    - git: https://github.com/postgres/postgres.git
releases:
  - releaseCycle: "18"
    releaseDate: 2025-09-25
    eol: 2030-11-14
    latest: "18.7"

  - releaseCycle: "17"
    releaseDate: 2024-09-26
    eol: 2029-11-08 # commentaire
    latest: "17.12"
    link: https://exemple.org/x

  - releaseCycle: "9.6"
    releaseDate: 2016-09-29
    eol: true
    link: null
---
Texte`);

test('fins de support : lecture, cycles et états', () => {
  assert.equal(PG.titre, 'PostgreSQL');
  assert.deepEqual(PG.cycles.map((c) => c.c), ['18', '17', '9.6']);
  assert.equal(PG.cycles[0].n, 'https://www.postgresql.org/docs/release/18.7/');
  assert.equal(PG.cycles[1].f, '2029-11-08');
  assert.equal(PG.cycles[2].n, undefined);
  assert.equal(cycleDe(PG, '17.4').c, '17');
  assert.equal(cycleDe(PG, '9.6-alpine').c, '9.6');
  assert.equal(etatCycle(PG.cycles[2], '2026-12-26'), 'finie');
  assert.equal(etatCycle(PG.cycles[1], '2026-12-26'), 'maintenue');
  assert.equal(etatCycle(PG.cycles[1], '2029-07-01'), 'bientot');
  assert.equal(etatCycle(PG.cycles[1], '2029-11-09'), 'finie');
  assert.deepEqual(cyclesEntre(PG, '9.6', '18').map((c) => c.c), ['17', '18']);
  assert.deepEqual(cyclesEntre(PG, '18', '18'), []);
});

test('versions citées : images officielles seulement', () => {
  const p = { postgresql: PG };
  const cite = (body, fm = {}, ids = []) => versionsCitees({ body, fm }, p, ids).map((x) => x.cycle.c);
  assert.deepEqual(cite('image: postgres:9.6-alpine'), ['9.6']);
  assert.deepEqual(cite('docker run -d -p 5432:5432 postgres:17'), ['17']);
  assert.deepEqual(cite('image: monprojet/postgres-client:9.6'), []);
  assert.deepEqual(cite('Migrer de 9.6 vers 17'), []);
  assert.deepEqual(cite('', { version_testee: 'PostgreSQL 17.2' }, ['postgresql']), ['17']);
  assert.deepEqual(cite('', { version_testee: 'Autre 17.2' }, ['postgresql']), []);
});

test('données livrées : dates lisibles et adresses sûres', () => {
  const d = JSON.parse(readFileSync(new URL('../../docs/catalogue/fins-de-vie.json', import.meta.url), 'utf8'));
  assert.match(d.genere, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Object.keys(d.produits).length > 150);
  for (const [id, p] of Object.entries(d.produits)) {
    assert.ok(p.titre && p.cycles.length, id);
    for (const c of p.cycles) {
      assert.ok(c.f === undefined || typeof c.f === 'boolean' || /^\d{4}-\d{2}-\d{2}$/.test(c.f), `${id} ${c.c}`);
      assert.ok(!c.n || c.n.startsWith('https://'), `${id} ${c.c}`);
    }
  }
});

test('différences : reconstruction exacte et contexte', () => {
  const rejouer = (d, sauf) => d.filter((x) => x.t !== sauf).map((x) => x.l).join('\n');
  let graine = 7;
  const r = (n) => (graine = (graine * 1103515245 + 12345) % 2147483648) % n;
  const mot = () => Array.from({ length: r(14) }, () => 'abcd'[r(4)]).join('\n');
  for (let i = 0; i < 400; i++) {
    const [a, b] = [mot(), mot()];
    const d = differences(a, b);
    assert.equal(rejouer(d, '+'), a);
    assert.equal(rejouer(d, '-'), b);
  }
  const long = Array.from({ length: 50 }, (_, i) => `l${i}`);
  const d = resserrer(differences(long.join('\n'), long.with(25, 'neuf').join('\n')), 2);
  assert.deepEqual(d.map((x) => x.saut ?? x.t), [23, ' ', ' ', '-', '+', ' ', ' ', 22]);
  assert.deepEqual(resserrer(differences('a', 'a')), []);
});

test('sections de versions et liens entre services', () => {
  const p = (path, body) => ({ path, title: path, body, fm: {}, parent: null });
  const pages = [
    p('10-a/01-app/01-x.md', '## Prérequis\n\nPHP 8.2 et [[02-postgresql/01-p|PostgreSQL]].\n\n## Montée de version\n\nLire les notes.\n\n## Mise à jour DNS dynamique\n\nx'),
    p('10-a/02-autre/01-x.md', 'Fonctionne sans PostgreSQL. Voir [[01-app/01-x|App]].'),
    p('11-bases-de-donnees/02-postgresql/01-p.md', 'Base.'),
  ];
  assert.deepEqual(sectionsVersions(pages).map((s) => s.titre), ['Montée de version']);
  const g = graphe(pages);
  const v = voisins(g, '11-bases-de-donnees/02-postgresql');
  assert.deepEqual(v.utilisePar.map((x) => x.id), ['10-a/01-app']);
  assert.deepEqual(voisins(g, '10-a/02-autre').lies.map((x) => x.id), ['10-a/01-app']);
});
