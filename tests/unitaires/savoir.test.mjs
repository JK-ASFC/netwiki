// Lecture des articles : tableaux, ports, comparaisons, conseils, Compose, parcours et révision.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cellules, tableaux } from '../../src/js/savoir/tableaux.js';
import { chercherPorts, cite, comparer, conseils, conseiller, fermerPorts, fichiersCompose, indexPorts, lirePorts } from '../../src/js/savoir/services.js';
import { avancement, PARCOURS } from '../../src/js/savoir/parcours.js';
import { cartesCommandes, cartesPorts, noter, seance } from '../../src/js/savoir/revision.js';
import { lireCatalogue } from '../../scripts/catalogue-app.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dossier = (title, children = []) => ({ type: 'folder', title, description: '', children });
const page = (p, title, body, parent = dossier('Test')) => {
  const x = { type: 'page', path: p, title, description: '', body, fm: {}, parent };
  parent.children.push(x);
  return x;
};

test('tableaux : liens, barres échappées et blocs de code', () => {
  assert.deepEqual(cellules('| [[a/b|Kea]] | `x \\| y` | z |'), ['[[a/b|Kea]]', '`x \\| y`', 'z']);
  const t = tableaux('## Ports\n\n```\n| pas | un tableau |\n| --- | --- |\n```\n\n| Port | Usage |\n| --- | --- |\n| 53 | DNS |\n');
  assert.equal(t.length, 1);
  assert.equal(t[0].section, 'Ports');
  assert.deepEqual(t[0].lignes, [['53', 'DNS']]);
});

test('ports : plages, protocoles et faux ports écartés', () => {
  assert.deepEqual(lirePorts('137-138/UDP'), { ports: [[137, 138]], proto: 'UDP' });
  assert.deepEqual(lirePorts('`8080` / `8443`').ports, [[8080, 8080], [8443, 8443]]);
  assert.deepEqual(lirePorts('2379 à 2381/TCP').ports, [[2379, 2381]]);
  assert.deepEqual(lirePorts('16379 (port + 10000)').ports, [[16379, 16379]]);
  assert.deepEqual(lirePorts('Protocole IP 50').ports, []);
  assert.deepEqual(lirePorts('70000').ports, []);
  assert.deepEqual(lirePorts('GigabitEthernet1/0/1').ports, []);
});

test('ports : « Portée » n’est pas un port, recherche par numéro et par mot', () => {
  const i = indexPorts([
    page('06-supervision/04-zabbix/01-a.md', 'Présentation', '| Port | Usage |\n| --- | --- |\n| 10050/TCP | Agent |\n| 161-162/UDP | SNMP |\n\n| Rôle | Portée |\n| --- | --- |\n| Admin | 12 |\n', dossier('Zabbix')),
    page('12-x/01-y/01-b.md', 'Autres', '| Outil | Port |\n| --- | --- |\n| Sonic | 1491 |\n'),
  ]);
  assert.equal(i.length, 3);
  assert.equal(chercherPorts(i, '162')[0].service, 'Zabbix');
  assert.equal(chercherPorts(i, 'zabbix agent').length, 1);
  assert.equal(chercherPorts(i, '1491')[0].service, 'Sonic');
  assert.equal(chercherPorts(i, '149').length, 0);
});

test('noms cités en entier', () => {
  assert.ok(cite('Zabbix ou LibreNMS', 'librenms'));
  assert.ok(!cite('Gogs', 'Go'));
  assert.ok(cite('Écrit en C++', 'C++'));
});

test('comparaison et conseils tirés des tableaux', () => {
  const p = [page('08-a/14-b/01-c.md', 'Comparatif', '## Choisir\n\n| Critère | Alpha | Beta |\n| --- | --- | --- |\n| Taille | 1 Mo | 5 Mo |\n\n| Besoin | Outil |\n| --- | --- |\n| Sauvegarde simple pour petite équipe | Alpha |\n')];
  const cat = [{ nom: 'Alpha', role: 'Sauvegarde', plateformes: 'Linux', wiki: '08-a/14-b' }, { nom: 'Beta', role: 'Sauvegarde', plateformes: 'Windows', wiki: '08-a/14-b' }];
  const avis = conseils(p);
  const r = comparer(cat, p, [], avis);
  assert.deepEqual(r.criteres.map((c) => [c.critere, c.valeurs]), [['Taille', ['1 Mo', '5 Mo']]]);
  assert.deepEqual(r.avis.map((a) => a.length), [1, 0]);
  const c = conseiller({ besoin: 'Une sauvegarde pour 20 postes', systeme: 'linux' }, cat, p, avis);
  assert.equal(c.postes, 20);
  assert.equal(c.avis[0].conseil, 'Alpha');
  assert.deepEqual(c.services.map((s) => s.service.nom), ['Alpha']);
  assert.deepEqual(conseiller({ besoin: 'quelle solution ?' }, cat, p, avis).services, []);
});

test('Compose : ports limités à la machine, sans toucher au reste', () => {
  const y = 'services:\n  web:\n    image: nginx\n    ports:\n      - "8080:80"\n      - 53:53/udp\n      - "10.0.0.5:81:81"\n    volumes:\n      - ./a:/a\n  b:\n    image: x\n    command: ["80:80"]\n    ports: ["90:90"]';
  const f = fermerPorts(y);
  assert.match(f, /- "127\.0\.0\.1:8080:80"\n {6}- "127\.0\.0\.1:53:53\/udp"\n {6}- "10\.0\.0\.5:81:81"/);
  assert.match(f, /command: \["80:80"\]/);
  assert.match(f, /ports: \["127\.0\.0\.1:90:90"\]/);
  const c = fichiersCompose([page('a/b/c.md', 'X', '## Installer\n\n```yaml compose.yaml\n' + y + '\n```\n\n```yaml\nservices:\n  - docker:dind\nimage: x\n```\n')]);
  assert.equal(c.length, 1);
  assert.deepEqual(c[0].images, ['nginx', 'x']);
});

test('parcours : tous les articles existent, sans doublon', () => {
  for (const p of PARCOURS) {
    const l = p.etapes.flatMap((e) => e.pages);
    assert.equal(new Set(l).size, l.length, p.id);
    for (const x of l) assert.ok(existsSync(path.join(racine, 'content', x)), x);
    const a = avancement(p, { [l[0]]: 1 });
    assert.deepEqual([a.faits, a.suivant], [1, l[1]]);
  }
});

test('révision : cartes, intervalles et séance', () => {
  const cartes = cartesCommandes([page('06-a/04-z/90-aide-memoire.md', 'Zabbix — aide-mémoire', '```bash\nzabbix_get -k a      # interroger une clé\nls \\                  # suite de ligne\n# titre\n```\n')]);
  assert.deepEqual(cartes.map((c) => [c.sujet, c.question, c.reponse]), [['Zabbix', 'Interroger une clé', 'zabbix_get -k a']]);
  assert.equal(cartesPorts([{ service: 'SSH', usage: 'Connexion', texte: '22', ports: [[22, 22]], path: 'a' }]).length, 1);
  assert.deepEqual(noter(undefined, 'su', 100), [1, 101]);
  assert.deepEqual(noter([1, 100], 'su', 100), [2, 103]);
  assert.deepEqual(noter([4, 100], 'oublie', 100), [0, 100]);
  assert.deepEqual(noter([9, 100], 'su', 100), [10, 190]);
  const c = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const s = seance(c, { a: [1, 99], b: [1, 98], c: [2, 105] }, 100, 1);
  assert.deepEqual(s.map((x) => x.id), ['b', 'a', 'd']);
});

test('catalogue embarqué : chaque service a un dossier existant', () => {
  const l = lireCatalogue();
  assert.ok(l.length > 1000);
  for (const s of l) assert.ok(existsSync(path.join(racine, 'content', s.wiki)) || existsSync(path.join(racine, 'content', s.wiki + '.md')), s.wiki);
});
