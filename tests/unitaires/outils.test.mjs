// Tests des calculateurs. Valeurs attendues relevées avec les outils de référence : ipaddress (Python), systemd-analyze,
// nft, iptables, openssl, stat. Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ip from '../../src/js/outils/ip.js';
import * as cron from '../../src/js/outils/planification.js';
import * as droits from '../../src/js/outils/droits.js';
import * as pare from '../../src/js/outils/parefeu.js';
import * as sto from '../../src/js/outils/stockage.js';
import { chercher, EXEMPLES } from '../../src/js/outils/regex.js';
import { lirePem, ecrireNom, verifierChaine } from '../../src/js/outils/certificat.js';

const reseau = (t) => {
  const c = ip.lireCidr(t);
  const s = ip.sousReseau(c);
  return [`${ip.ecrireIP(c.v, s.reseau)}/${c.prefixe}`, ip.ecrireIP(c.v, s.premierHote), ip.ecrireIP(c.v, s.dernierHote), s.hotes];
};

test('sous-réseaux IPv4 et IPv6', () => {
  assert.deepEqual(reseau('10.0.20.5/22'), ['10.0.20.0/22', '10.0.20.1', '10.0.23.254', 1022n]);
  assert.deepEqual(reseau('192.168.1.200 255.255.255.128'), ['192.168.1.128/25', '192.168.1.129', '192.168.1.254', 126n]);
  assert.deepEqual(reseau('10.0.0.4/31'), ['10.0.0.4/31', '10.0.0.4', '10.0.0.5', 2n]);
  assert.deepEqual(reseau('2001:db8:0:1::5/64').slice(0, 1), ['2001:db8:0:1::/64']);
  for (const x of ['10.0.0.256/24', '10.0.0.1/33', '10.0.0.0 255.0.255.0', '1::2::3/64', '2001:db8::/129', 'abc']) assert.equal(ip.lireCidr(x), null, x);
});

test('écriture IPv6 abrégée (RFC 5952)', () => {
  const e = (x) => ip.ecrireIP(6, ip.lireIP(x).n);
  assert.equal(e('1:0:0:2:0:0:0:3'), '1:0:0:2::3');
  assert.equal(e('2001:DB8:0:1:1:1:1:1'), '2001:db8:0:1:1:1:1:1');
  assert.equal(e('0:0:0:0:0:0:0:0'), '::');
  assert.equal(e('::ffff:c000:201'), '::ffff:192.0.2.1');
});

test('plan d’adressage : tailles, alignement, aucun chevauchement', () => {
  const p = ip.planAdressage({ base: ip.lireCidr('10.0.0.0/16'), sites: ['A', 'B'], vlans: ip.lireVlans('10 Postes 120\n20 Serveurs 30\n30 Tel 60'), marge: 20 });
  assert.equal(p.prefixeSite, 23);
  const plages = p.sites.flatMap((s) => s.lignes.map((l) => [l.r.reseau, l.r.derniere])).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  for (let i = 1; i < plages.length; i++) assert.ok(plages[i][0] > plages[i - 1][1]);
  assert.throws(() => ip.planAdressage({ base: ip.lireCidr('10.0.0.0/24'), sites: ['A', 'B'], vlans: [{ id: 1, nom: 'x', hotes: 200 }] }), /au moins un \/23/);
  assert.throws(() => ip.lireVlans('10 A 5\n10 B 5'), /deux fois/);
});

test('cron : phrase, équivalent systemd et prochaines dates', () => {
  const c = (e) => cron.lireCron(e);
  assert.equal(cron.decrireCron(c('0 8-18 * * 1-5')), 'Toutes les heures de 8 h 00 à 18 h 00, du lundi au vendredi.');
  assert.equal(cron.decrireCron(c('30 4 1,15 * 5')), 'À 4 h 30, les 1er et 15 du mois, et aussi le vendredi.');
  assert.deepEqual(cron.versOnCalendar(c('30 4 1,15 * 5')), ['*-*-01,15 04:30:00', 'Fri *-*-* 04:30:00']);
  assert.deepEqual(cron.versOnCalendar(c('*/15 * * * 1-5')), ['Mon..Fri *-*-* *:00/15:00']);
  assert.deepEqual(cron.prochaines(c('0 0 29 2 *'), 1, new Date(2026, 11, 25)).map((d) => d.getFullYear()), [2028]);
  assert.equal(cron.prochaines(c('0 0 31 2 *'), 1, new Date(2026, 11, 25)).length, 0);
  for (const x of ['* * * *', '60 * * * *', '5-1 * * * *', '*/0 * * * *', '@reboot']) assert.throws(() => c(x), undefined, x);
});

test('cron : caractères spéciaux protégés pour chaque outil', () => {
  const c = cron.lireCron('0 1 * * *');
  assert.equal(cron.ligneCrontab(c, 'date +%F'), '0 1 * * * date +\\%F');
  assert.match(cron.unitesSystemd(c, { nom: 'x', commande: "date +%F '$HOME'" }).service, /ExecStart=\/bin\/sh -c 'date \+%%F \\'\$\$HOME\\''/);
});

test('droits : octal, lettres, umask et ACL', () => {
  for (const [n, s] of [['755', 'rwxr-xr-x'], ['2775', 'rwxrwsr-x'], ['4711', 'rws--x--x'], ['1777', 'rwxrwxrwt'], ['7000', '--S--S--T']]) {
    assert.equal(droits.symbolique(droits.lireDroits(n)), s);
    assert.equal(droits.octal(droits.lireDroits(s)), n);
  }
  assert.equal(droits.lireDroits('888'), null);
  assert.deepEqual(droits.appliquerUmask('027'), { fichier: 0o640, dossier: 0o750 });
  assert.throws(() => droits.commandesAcl({ type: 'u', nom: 'a;id', droits: 'r--', chemin: '/x' }));
  assert.equal(droits.commandesAcl({ type: 'u', nom: 'bob', droits: 'r--', chemin: "/a b/it's" }).appliquer[0], "setfacl -m u:bob:r-- -- '/a b/it'\\''s'");
});

test('pare-feu : quatre syntaxes et saisies refusées', () => {
  const r = pare.lireRegle({ sens: 'entree', action: 'autoriser', proto: 'tcp', source: '10.0.20.5/24', ports: '22, 443,8000-8010', interfaceLinux: 'eth0', nom: 'Admin "web"; $(id)' });
  assert.match(pare.versNftables(r), /iifname "eth0" ip saddr 10\.0\.20\.0\/24 tcp dport \{ 22, 443, 8000-8010 \} accept comment "Admin web \(id\)"/);
  assert.match(pare.versIptables(r), /^iptables -A INPUT -i eth0 -p tcp -s 10\.0\.20\.0\/24 -m multiport --dports 22,443,8000:8010 /);
  assert.match(pare.versWindows(r), /-Direction Inbound -Action Allow -Protocol TCP -LocalPort 22,443,8000-8010 -RemoteAddress 10\.0\.20\.0\/24/);
  assert.equal(pare.versPfsense(r), null); // easyrule n'accepte pas de plage de ports
  assert.doesNotMatch(pare.versNftables(r) + pare.versWindows(r), /\$|"web"/);
  for (const x of [{ ports: '70000' }, { source: '10.0.0.0/40' }, { interfaceLinux: 'eth0; reboot' }, { source: '10.0.0.1', destination: '::1' }]) assert.throws(() => pare.lireRegle({ proto: 'tcp', ...x }));
});

test('RAID et ZFS : capacité et pannes supportées', () => {
  const r = (niveau, disques, o = {}) => sto.calculerRaid({ niveau, disques, tailleTo: 4, ...o });
  assert.deepEqual([r('raid5', 4).utile, r('raid6', 6).utile, r('raid10', 6).utile], [12e12, 16e12, 12e12]);
  assert.equal(r('raidz2', 6).garantis, 2);
  assert.equal(sto.secteursRaidz(131072, 6, 2), 48);
  assert.equal(sto.secteursRaidz(131072, 8, 1), 38); // 32 données + 5 parités, arrondi à un multiple de 2
  assert.throws(() => r('raid5', 2));
  assert.throws(() => r('raid10', 5));
});

test('transfert : durée, débit et espace', () => {
  assert.equal(sto.dureeTransfert(1e12, 1000, 100), 8000);
  assert.equal(sto.ecrireDuree(8000), '2 h 13 min');
  assert.equal(sto.espaceSauvegarde(100, { completes: 2, incr: 10, modif: 5, reduction: 50 }), 125);
});

test('expressions régulières : chaque exemple trouve ses lignes', () => {
  const n = (id) => { const e = EXEMPLES.find((x) => x.id === id); return chercher(e.regex, e.options, e.texte).map((l) => l.trouves.length); };
  assert.deepEqual([n('ssh'), n('web'), n('ip'), n('postfix')], [[1, 1, 0], [0, 1, 0], [2, 0], [1, 0]]);
  assert.deepEqual(chercher('(a)(b)?', '', 'a')[0].trouves[0].groupes, [['1', 'a'], ['2', '']]);
});

const PEM = `-----BEGIN CERTIFICATE-----
MIIDZzCCAk+gAwIBAgIUXHYEhRGkBq65GJmT3KmwAUeiwEIwDQYJKoZIhvcNAQEL
BQAwOzELMAkGA1UEBhMCRlIxGDAWBgNVBAoMD1NvY2nDqXTDqSDDiXTDqTESMBAG
A1UEAwwJQUMgUmFjaW5lMB4XDTI2MTIyNTIyNTUxMVoXDTM2MTIyMjIyNTUxMVow
OzELMAkGA1UEBhMCRlIxGDAWBgNVBAoMD1NvY2nDqXTDqSDDiXTDqTESMBAGA1UE
AwwJQUMgUmFjaW5lMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyAqU
DYWMmSUrs+alNSz8wJEmenVKCQXSyFu1xgebrumvPwUI43Ax5V6NHY9Fy5CxP37w
UvOXFqLZM/Ip/HqrltOvA/l00WvHPkSNG6yj+8DJvJqzLZzpH9Re/TgtUBYzQBVo
0FzTmUvU9NPTMcYIoS7yVVjJqjg1ruVET6qsl9AoBUYfHuZ1qg47RjNczPH2ecqj
57D/uxVb4sn3O5FiOZNzKKgxuJBVzNXeN8nlh9AhKAKkDvmvLI+1uqY57YtwucRH
XDVzKanY0Ga61eluijPJi2kNgyII/zdABtkOHsXFdC//AloozCWi8um1wSFRVW6V
aeHQtNjGyuT6A6rn3wIDAQABo2MwYTAdBgNVHQ4EFgQUMfumrjX+gC4ecLM4QNR5
IHR3DVEwHwYDVR0jBBgwFoAUMfumrjX+gC4ecLM4QNR5IHR3DVEwDwYDVR0TAQH/
BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQELBQADggEBAIZzjwmT
0w3usDj8CRdVzneNxA8KZorID6UtdB1Ps+NT6S/sP9ia84jo4Tzdkw1M+ZhQ9tM8
4H6M2NYXPVwpzwlqe+tknwntruIghpGCDskIeIV3bTfs2LJ3M8tYWzXeamekuIow
8eLg4YizMyF4EIV8orvUSviv8S12g/+/0A61b046ptrJE57KFHFKtXML2Hu2rNIX
Unvjm4YTunE4LneO3zKs5kDKsChlTvRILyr1TzkkLv4fCrd98IhP/70GBp7hlvdu
wdrWOdngM45WAfNNK+NAfdMU5JyYjYT4QKNptYQsFVUfYqW9aED7sBFg6aC0qf36
D5nspV/O+tb0KUo=
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIIC1TCCAb2gAwIBAgIUUKxAvHsSmD0h2myNr7j9XAM1rskwDQYJKoZIhvcNAQEL
BQAwOzELMAkGA1UEBhMCRlIxGDAWBgNVBAoMD1NvY2nDqXTDqSDDiXTDqTESMBAG
A1UEAwwJQUMgUmFjaW5lMB4XDTI2MTIyNTIyNTUxMVoXDTI3MDExNDIyNTUxMVow
HjEcMBoGA1UEAwwTc3J2LmNvcnAuZXhlbXBsZS5mcjBZMBMGByqGSM49AgEGCCqG
SM49AwEHA0IABOFUJOyvV2Ari6734IZExOQC/gMCro4O20NmL49B4IzCgjQ7R/xo
kGSmBTbkzL++ALohOxLi70TYFzbIpZeaYD+jgbgwgbUwRAYDVR0RBD0wO4ITc3J2
LmNvcnAuZXhlbXBsZS5mcoIMKi5leGVtcGxlLmZyhwQKABQFhxAgAQ24AAAAAAAA
AAAAAAAFMA4GA1UdDwEB/wQEAwIDiDAdBgNVHSUEFjAUBggrBgEFBQcDAQYIKwYB
BQUHAwIwHQYDVR0OBBYEFIL1i2gY7Iu7hm+olxYl2HhOWVBpMB8GA1UdIwQYMBaA
FDH7pq41/oAuHnCzOEDUeSB0dw1RMA0GCSqGSIb3DQEBCwUAA4IBAQCQLnV0czk1
SV6S9tCxB1rtfq+Mk1vD95oRyBL889Rhs4t9VJXw/cwSOdWWey6v7emgaHxGvba8
gGWfdmscgswUuUo5XM+q8VQwhuJ0LVJ8srREGZsfST0kF5ytSQgukax8NW58/w0W
Xu5wj4YqS/vH8agk/hAWcXShfXW0nugwZF5HFoKRsxumV5MxI8uH9JK7/edXjrlb
G+qxrtiHNSN4xOxeqfxhw3M87pDxgN4L28ZTUknti5lH0thDZ/OSzjPMjfmEtYJS
U3PdTzJxNIOQmgvhX4Nx8dW5+S4zUJN5kem0Y6Zhva2wVl6lIXYdejBoTd+eNRTZ
G0C6+NY8ME+I
-----END CERTIFICATE-----`;

test('certificat : lecture et chaîne remise dans l’ordre', () => {
  const certs = lirePem(PEM);
  const [ac, srv] = certs;
  assert.equal(ecrireNom(ac.sujet), 'C=FR, O=Société Été, CN=AC Racine');
  assert.deepEqual([ac.ac, srv.ac, srv.typeCle], [true, false, 'ECDSA P-256']);
  assert.deepEqual(srv.noms, ['srv.corp.exemple.fr', '*.exemple.fr', '10.0.20.5', '2001:db8::5']);
  assert.deepEqual(srv.etendus, ['serveur TLS', 'client TLS']);
  const ch = verifierChaine(certs, srv.debut + 1000);
  assert.deepEqual([ch.suite[0] === srv, ch.complete], [true, true]);
  assert.ok(verifierChaine([srv], srv.fin + 1).problemes.some((x) => x.startsWith('Expiré')));
  assert.throws(() => lirePem('rien'), /Aucun certificat/);
  assert.throws(() => lirePem('-----BEGIN CERTIFICATE-----\nMIIC\n-----END CERTIFICATE-----'));
});
