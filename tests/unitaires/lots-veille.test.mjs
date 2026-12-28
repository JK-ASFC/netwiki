// Découpage des nouveautés de la veille. Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { decouper } from '../../scripts/lots-veille.mjs';

const n = (id, wiki, ...drapeaux) => ({ id, wiki, drapeaux });
const ids = (l) => l.map((x) => x.id);

test('veille : sécurité puis changements puis le reste, fiche jamais partagée', () => {
  const { lots, reportes } = decouper([n('a', 'f1'), n('b', 'f2', 'changements'), n('c', 'f3', 'sécurité'), n('d', 'f1', 'sécurité')], 3, 6);
  assert.deepEqual(lots.map(ids), [['a', 'd', 'c'], ['b']]);
  assert.deepEqual(reportes, []);
});

test('veille : au-delà du nombre de lots, rien ne disparaît', () => {
  const tout = Array.from({ length: 10 }, (_, i) => n(`s${i}`, `f${i}`, ...(i === 9 ? ['sécurité'] : [])));
  const { lots, reportes } = decouper(tout, 2, 3);
  assert.equal(lots[0][0].id, 's9');
  assert.equal(lots.flat().length + reportes.length, 10);
  assert.ok(lots.length === 3 && lots.every((l) => l.length <= 2));
  assert.deepEqual(decouper([]), { lots: [], reportes: [] });
});
