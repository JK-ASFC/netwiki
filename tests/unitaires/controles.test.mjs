// Tests unitaires des contrôles du wiki. Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerReference, commandes, controler, optionsDe } from '../../scripts/commandes.mjs';
import { doublons, emplacements, noms } from '../../scripts/doublons.mjs';
import { amont, cmp, depuisPaquet, registre, stable } from '../../scripts/versions-paquets.mjs';
import { horsPerimetre, sectionsEnDouble, titreParasite } from '../../scripts/controle-pr.mjs';

const ref = { git: new Set(['amend', 'message']), docker: new Set(['rm', 'name', 'gpus']), restic: new Set(['repo']), npx: new Set(['yes']), gdb: new Set(['args']) };
const ecarts = (sh) => controler('```bash\n' + sh + '\n```', ref).ecarts.map((e) => `${e.outil} --${e.option}`);

test('commandes : options connues, inconnues et exceptions', () => {
  assert.deepEqual(ecarts('git commit --amend --message "x --faux"'), []);
  assert.deepEqual(ecarts('git commit --inventee | restic --bidon'), ['git --inventee', 'restic --bidon']);
  assert.deepEqual(ecarts('git commit --no-amend --help'), []);
  assert.deepEqual(controler('```bash\ngit x --y\n```', ref, { git: { y: 'source' } }).ecarts, []);
});

test('commandes : sudo, variables, commentaires, continuation et numéro de ligne', () => {
  assert.deepEqual(ecarts('sudo -u bob VAR=1 git a --faux # --autre'), ['git --faux']);
  const r = controler('texte\n\n```bash\necho a\ngit commit \\\n  --amend \\\n  --faux\n\nrestic --bidon\n```', ref);
  assert.deepEqual(r.ecarts.map((e) => e.ligne), [5, 9]);
});

test('commandes : les options du programme lancé ne sont pas celles du lanceur', () => {
  assert.deepEqual(optionsDe('docker', ['run', '--rm', '--name', 'x', '-p', '80:80', 'image', '--api-key', 'k']), ['rm', 'name']);
  assert.deepEqual(optionsDe('npx', ['--yes', 'eslint', '--fix']), ['yes']);
  assert.deepEqual(optionsDe('gdb', ['--args', './p', '--config', 'x']), ['args']);
  assert.deepEqual(optionsDe('git', ['a', '--', '--x']), []);
});

test('commandes : documents intégrés et blocs non shell ignorés', () => {
  assert.deepEqual(ecarts("cat > f <<'EOF'\ngit --faux\nEOF\ngit --vrai-faux"), ['git --vrai-faux']);
  assert.deepEqual(controler('```yaml\ngit --faux\n```', ref).ecarts, []);
  assert.deepEqual(commandes('a && b; c').map((x) => x[0]), ['a', 'b', 'c']);
});

test('commandes : la référence livrée est exploitable', () => {
  const { reference } = chargerReference();
  assert.ok(Object.keys(reference).length > 300);
  assert.ok(reference.git.has('amend') && reference.kubectl.has('all-namespaces'));
  assert.ok(!reference.ntopng.has('local-networks-only'));
});

test('doublons : même service dans deux dossiers', () => {
  const connus = new Set(['quickwit', 'apache', 'php']);
  const d = [{ chemin: 'a/moteurs', titre: 'Solr et Quickwit' }, { chemin: 'b/logs', titre: 'Journaux' }, { chemin: 'c/apache', titre: 'Apache' }, { chemin: 'c/php', titre: 'PHP' }];
  const p = [{ chemin: 'b/logs/01-q.md', titre: 'Quickwit — journaux' }, { chemin: 'c/apache/05.md', titre: 'PHP et applications' }, { chemin: 'b/logs/90-x.md', titre: 'PHP' }];
  assert.deepEqual(doublons(emplacements(p, d, connus)).map((x) => x.nom), ['quickwit']);
  assert.deepEqual(doublons(emplacements(p, d, connus), { quickwit: 'voulu' }), []);
  assert.deepEqual(noms('Celery, Dramatiq et RQ — files'), ['celery dramatiq et rq', 'celery', 'dramatiq', 'rq']);
});

test('demande de fusion : titres parasites et sections en double', () => {
  for (const t of ['``` docs(x): y', '```', '- ajout de x', 'Voici le message de commit', 'ok']) assert.ok(titreParasite(t), t);
  for (const t of ['Contenu : lot 190 — Kea', 'docs(traefik): enrichir', 'Bump minimatch', "Enrichir l'article"]) assert.equal(titreParasite(t), null, t);
  assert.deepEqual(sectionsEnDouble('## A\n### x\n## B\n### x\n## A\n```\n## B\n```'), ['A']);
  assert.deepEqual(horsPerimetre(['content/a.md', 'README.md', 'docs/catalogue/suivi.json', 'docs/x.md']), ['README.md', 'docs/x.md']);
});

test('veille : versions stables, comparaison et version amont', async () => {
  for (const v of ['3.0.0-rc1', '6.2.0-M1', 'v5.0.0-alpha8', '7.0.0-alpha.1', '2.0.0.CR1', '1.0-SNAPSHOT', '4.0b-2-beta']) assert.equal(stable(v), false, v);
  for (const v of ['3.8.0.Final', '3.7.0-2.2', 'v4.2.30', '10.6p2', '9.2.1252', '2.13-4.4.0']) assert.equal(stable(v), true, v);
  assert.ok(cmp('v1.10.0', '1.9.9') > 0 && cmp('release_3_2_7', '3.2.7') === 0);
  assert.equal(amont('1:2.15.0+ds1-2ubuntu1'), '2.15.0');
  assert.equal(amont('2.23.4+ds+~0.5.5-1'), '2.23.4');
  assert.ok(registre('pypi:celery') && !registre('nix:keycloak') && !registre(null));
  await assert.rejects(depuisPaquet('inconnu:x'), /source inconnue/);
});
