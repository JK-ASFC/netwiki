// Glossaire, modèles à imprimer, recherches sans résultat.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lireGlossaire } from '../../scripts/catalogue-app.mjs';
import { documentModele, MODELES } from '../../src/js/savoir/modeles.js';
import { ajouterRecherche, parDemande, retirerRecherche } from '../../src/js/savoir/recherches.js';
import { indexSigles, trouverSigles } from '../../src/js/savoir/sigles.js';

test('glossaire : chaque ligne a un sigle, un nom et une explication, sans doublon', () => {
  const l = lireGlossaire();
  assert.ok(l.length > 280);
  assert.equal(new Set(l.map(([s, n]) => `${s}|${n}`)).size, l.length);
  for (const [s, , t] of l) {
    assert.match(s, /^(E\/S|[\p{L}][\p{L}\p{N}]{1,7})$/u, s);
    assert.match(t, /\.$/, `${s} : phrase finie`);
    assert.ok(t.length < 170, `${s} : trop long`);
  }
  assert.throws(() => lireGlossaire('DNS | Domain Name System'), /invalide/);
});

test('sigles : entiers, une seule fois, hors noms composés', () => {
  const index = indexSigles([['DNS', 'a', 'b.'], ['IP', 'a', 'b.'], ['SAN', 'a', 'b.'], ['SAN', 'c', 'd.'], ['E/S', 'a', 'b.']]);
  assert.equal(index.get('SAN').length, 2);
  const de = (t, vus) => trouverSigles(t, index, vus).map((x) => x.sigle);
  assert.deepEqual(de('Le DNS, puis le DNS. Une IP.'), ['DNS', 'IP']);
  assert.deepEqual(de('TCP/IP, DNS-01, DNSSEC, IP_LOCAL, SANTÉ, DNS.exemple'), []);
  assert.deepEqual(de('Des E/S lentes (SAN)'), ['E/S', 'SAN']);
  assert.deepEqual(de('DNS', new Set(['DNS'])), []);
  assert.equal(trouverSigles('Un DNS', index)[0].debut, 3);
});

test('modèles : tableaux réguliers et en-tête protégé', () => {
  for (const m of MODELES) {
    const doc = documentModele(m, { organisation: 'A|B\n<b>', redacteur: 'C', date: '1/2/2026' });
    assert.match(doc, /\| A B {2}b {0,2}\| C \| 1\/2\/2026 \|/);
    for (const bloc of doc.trim().split('\n\n').filter((b) => b.startsWith('|'))) {
      const n = bloc.split('\n').map((l) => l.split('|').length);
      assert.equal(new Set(n).size, 1, `${m.id} : ${bloc.split('\n')[0]}`);
    }
  }
});

test('recherches sans résultat : comptées, triées, retirées', () => {
  let l = ajouterRecherche([], 'Zorglub', 1);
  l = ajouterRecherche(l, 'autre', 2);
  l = ajouterRecherche(l, '  zorglüb ', 3);
  assert.deepEqual(parDemande(l).map((r) => [r.q, r.n]), [['zorglüb', 2], ['autre', 1]]);
  assert.equal(ajouterRecherche(l, 'ab'), l);
  assert.equal(ajouterRecherche(l, '>commande'), l);
  assert.equal(retirerRecherche(l, 'ZORGLUB').length, 1);
  for (let i = 0; i < 250; i++) l = ajouterRecherche(l, `mot ${i}`, 10 + i);
  assert.equal(l.length, 200);
});
