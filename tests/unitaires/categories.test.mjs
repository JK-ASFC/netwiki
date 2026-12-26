// Catégories gardées sur l'appareil (version web et mobile).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categorieDe, differences, filtreVisible, lireExclues } from '../../src/platform/categories.js';

test('catégories : chemin et choix enregistré', () => {
  assert.equal(categorieDe('05-web/03-nginx/a.md'), '05-web');
  assert.equal(categorieDe('00-bienvenue.md'), '');
  assert.deepEqual(lireExclues(['b', 'b', 'inconnue'], ['a', 'b']), ['b']);
  assert.deepEqual(lireExclues(null, ['a']), []);
  assert.deepEqual(lireExclues(['a', 'b'], ['a', 'b']), [], 'jamais un wiki vide');
  assert.deepEqual(differences(['a', 'b'], ['b', 'c']), { ajoutees: ['a'], retirees: ['c'] });
});

test('catégories : les articles de l’utilisateur restent visibles', () => {
  const v = filtreVisible(['05-web'], ['05-web/03-nginx/ma-note.md']);
  assert.ok(v('00-bienvenue.md') && v('02-dns/_folder.json') && v('05-web/03-nginx/ma-note.md'));
  assert.ok(v('05-web/_folder.json') && v('05-web/03-nginx/_folder.json'));
  assert.ok(!v('05-web/03-nginx/01-presentation.md') && !v('05-web/04-caddy/_folder.json'));
});
