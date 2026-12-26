// Tests de l'analyse des commandes, des valeurs de page et de la recherche d'erreurs.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as cmd from '../../src/js/commandes.js';
import { detecterValeurs, remplacerValeurs } from '../../src/js/valeurs.js';
import { chercherErreur, indexErreurs, lignesDepannage } from '../../src/js/erreurs.js';

const types = (c, l = 'bash') => cmd.risques(c, l).map((r) => r.type);
const retour = (c, l = 'bash') => cmd.retourArriere(c, l)?.commandes.map((x) => x.commande) ?? null;

test('découpage : suites de ligne, documents, commentaires et guillemets', () => {
  assert.deepEqual(cmd.lignesCommandes('# note\ncat > f <<EOF\nrm -rf /\nEOF\nls \\\n  -l'), ['cat > f <<EOF', 'ls  -l']);
  assert.deepEqual(cmd.jetons('echo "a | b" \'c d\' $(date +%F) x>f 2>&1 # fin').map((j) => j.t), ['echo', '"a | b"', "'c d'", '$(date +%F)', 'x', '>', 'f', '2>&1']);
  assert.deepEqual(cmd.commandesSimples('FOO=1 sudo -u bob /usr/bin/ls -l && id | wc -l').map((c) => c.outil), ['ls', 'id', 'wc']);
});

test('dangers : signalés dans les commandes, pas dans le texte', () => {
  assert.deepEqual(types('sudo rm -rf /srv/x'), ['Efface des données']);
  assert.deepEqual(types('iptables -P INPUT DROP'), ['Peut couper le réseau']);
  assert.deepEqual(types('Restart-Computer', 'powershell'), ['Arrête ou redémarre la machine']);
  assert.deepEqual(types('DROP TABLE clients;', 'sql'), ['Efface des données']);
  for (const c of ['# rm -rf /', 'echo "rm -rf /"', 'cat > f <<EOF\nrm -rf /\nEOF', 'rsync -a --delete --dry-run a/ b/', './shutdown.sh', 'shutdown -c', 'git push --force-with-lease', 'rm fichier']) assert.deepEqual(types(c), [], c);
  assert.deepEqual(types('-- DROP TABLE x', 'sql'), []);
});

test('retour en arrière : commandes inverses, de la dernière à la première', () => {
  assert.deepEqual(retour('apt install -y nginx\nsystemctl enable --now nginx'), ['systemctl disable --now nginx', 'apt remove nginx']);
  assert.deepEqual(retour('ufw allow 22/tcp'), ['ufw delete allow 22/tcp']);
  assert.deepEqual(retour('iptables -I INPUT 1 -s 10.0.99.5 -j ACCEPT'), ['iptables -D INPUT -s 10.0.99.5 -j ACCEPT']);
  assert.deepEqual(retour('mount -t nfs -o vers=4.2 nas:/x /mnt/x'), ['umount /mnt/x']);
  assert.deepEqual(retour('mount /mnt/x -o ro,remount'), null);
  assert.deepEqual(retour('usermod -aG libvirt,kvm alice'), ['gpasswd -d alice libvirt\ngpasswd -d alice kvm']);
  assert.deepEqual(retour('New-NetFirewallRule -DisplayName "Web 80" -LocalPort 80', 'powershell'), ['Remove-NetFirewallRule -DisplayName "Web 80"']);
  assert.match(cmd.retourArriere('mkfs.ext4 /dev/sdb1', 'bash').notes[0], /Pas de retour possible/);
  assert.equal(retour('ls -l'), null);
});

const FICHE = '\n## Rôle\n\nCrée / extrait des archives.\n\n## Options\n\n| Option | Rôle |\n| --- | --- |\n| `-x` | extrait |\n| `-z` | gzip |\n| `-f ‹archive›` | fichier archive |\n| ⚠️ `--delete, --remove` | supprime |\n\n## Exemples\n';
test('explication : options groupées, valeurs, et rien d’inventé', () => {
  const ref = cmd.construireReference([{ path: '27-commandes/01-bash/03-a/tar.md', title: 'tar', body: FICHE }]);
  const m = cmd.expliquer('sudo tar -xzf a.tgz --remove --zorg /srv | zut', ref);
  assert.deepEqual(m.map((x) => [x.t, x.genre]), [['sudo', 'outil'], ['tar', 'outil'], ['-xzf', 'option'], ['a.tgz', 'valeur'], ['--remove', 'option'], ['--zorg', 'inconnu'], ['/srv', 'arg'], ['|', 'op'], ['zut', 'inconnu']]);
  assert.equal(m[2].role, '-x : extrait ; -z : gzip ; -f : fichier archive');
  assert.equal(m[4].risque, true);
});

test('script : sections, avertissements, langages séparés', () => {
  const b = cmd.blocsCommandes('## Un\n```bash\nid\n```\n```yaml\na: 1\n```\n### Deux\n```bash title="nettoyage"\nrm -rf /x\n```\n');
  assert.deepEqual(b.map((x) => [x.section, x.titre, x.code]), [['Un', '', 'id'], ['Deux', 'nettoyage', 'rm -rf /x']]);
  assert.match(cmd.assemblerScript('T', b, false), /^#!\/usr\/bin\/env bash\n# T\n[^]*# ===== Un =====\nid\n\n# ===== Deux =====\n# nettoyage\n# ATTENTION : efface des données[^\n]*\nrm -rf \/x\n$/);
});

test('valeurs de page : relevé et remplacement en une passe', () => {
  const corps = 'texte 10.9.9.9\n```bash\nssh srv-web-01.corp.exemple.fr\nip a add 10.0.20.5/24 dev ens192\nping 10.0.20.5\ncurl 127.0.0.1 <jeton>\n```\n';
  assert.deepEqual(detecterValeurs(corps).map((v) => v.valeur).sort(), ['10.0.20.5', '10.0.20.5/24', '<jeton>', 'ens192', 'srv-web-01.corp.exemple.fr'].sort());
  const f = remplacerValeurs({ '10.0.20.5': '10.0.20.6', '10.0.20.6': '1.1.1.1', ens192: 'eth0' });
  assert.equal(f('10.0.20.5 10.0.20.55 10.0.20.5/24 10.0.20.6 ens1920 ens192'), '10.0.20.6 10.0.20.55 10.0.20.5/24 1.1.1.1 ens1920 eth0');
  assert.equal(remplacerValeurs({}), null);
});

test('erreurs : la bonne ligne malgré la date, l’adresse et le numéro de processus', () => {
  const corps = '| Symptôme | Cause | Solution |\n| --- | --- | --- |\n| `bind() to 0.0.0.0:80 failed (98: Address already in use)` | Port occupé | `ss -ltnp` |\n| Page blanche | PHP | Journaux |\n';
  assert.equal(lignesDepannage(corps).length, 2);
  const ix = indexErreurs([{ path: '05-web/03-nginx/08-x.md', title: 'Dépannage', body: corps }, { path: 'b.md', title: 'b', body: '| Port | Usage |\n| --- | --- |\n| 80 | web |\n' }]);
  const r = chercherErreur('Dec 22 10:00:01 srv nginx[123]: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)', ix);
  assert.equal(r[0].colonnes[0][1], 'Port occupé');
  assert.deepEqual(chercherErreur('bonjour à tous', ix), []);
});
