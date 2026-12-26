// Essai d'expressions régulières sur des lignes de journal. Exécuté dans un « worker » quand c'est possible,
// pour pouvoir arrêter une expression trop lente. Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

export const EXEMPLES = [
  { id: 'ssh', nom: 'Échecs de connexion SSH', regex: 'Failed password for (?:invalid user )?(?<utilisateur>\\S+) from (?<ip>\\S+) port (?<port>\\d+)', options: '',
    texte: 'Dec 22 03:14:07 srv-ssh-01 sshd[2211]: Failed password for root from 203.0.113.45 port 51122 ssh2\nDec 22 03:14:09 srv-ssh-01 sshd[2213]: Failed password for invalid user admin from 203.0.113.45 port 51140 ssh2\nDec 22 08:02:31 srv-ssh-01 sshd[2954]: Accepted publickey for alice from 10.0.20.15 port 60312 ssh2' },
  { id: 'web', nom: 'Erreurs 5xx d’un serveur web', regex: '^(?<ip>\\S+) \\S+ \\S+ \\[(?<date>[^\\]]+)\\] "(?<methode>[A-Z]+) (?<chemin>\\S+)[^"]*" (?<code>5\\d\\d) ', options: '',
    texte: '10.0.20.15 - - [22/Dec/2026:09:12:01 +0100] "GET / HTTP/1.1" 200 5124 "-" "curl/8.5.0"\n198.51.100.7 - - [22/Dec/2026:09:12:03 +0100] "POST /api/login HTTP/1.1" 502 157 "-" "Mozilla/5.0"\n198.51.100.7 - - [22/Dec/2026:09:12:04 +0100] "GET /favicon.ico HTTP/1.1" 404 153 "-" "Mozilla/5.0"' },
  { id: 'ip', nom: 'Adresses IPv4', regex: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', options: '',
    texte: 'DROP IN=eth0 SRC=198.51.100.23 DST=10.0.10.5 PROTO=TCP DPT=22\nversion 999.1.2.3 : ce n’est pas une adresse' },
  { id: 'postfix', nom: 'Messages Postfix différés', regex: 'to=<(?<destinataire>[^>]+)>.*status=deferred \\((?<raison>[^)]*)\\)', options: '',
    texte: 'Dec 22 10:01:12 mx1 postfix/smtp[812]: 4F1A22: to=<bob@exemple.fr>, relay=none, delay=30, status=deferred (connect to mail.exemple.fr[203.0.113.9]:25: Connection timed out)\nDec 22 10:01:15 mx1 postfix/smtp[813]: 5A0B31: to=<alice@exemple.fr>, relay=mx.exemple.fr[203.0.113.8]:25, status=sent (250 2.0.0 Ok)' },
];

/** Cherche ligne par ligne : [{ ligne, trouves: [{ debut, fin, groupes: [[nom, valeur]] }] }]. */
export function chercher(regex, options, texte) {
  const re = new RegExp(regex, [...new Set('g' + String(options).replace(/[^ius]/g, ''))].join(''));
  return String(texte).split('\n').slice(0, 5000).map((ligne) => {
    const trouves = [];
    for (const m of ligne.matchAll(re)) {
      const noms = Object.entries(m.groups || {});
      const groupes = noms.length ? noms : m.slice(1).map((v, i) => [String(i + 1), v]);
      trouves.push({ debut: m.index, fin: m.index + m[0].length, groupes: groupes.map(([k, v]) => [k, v ?? '']) });
      if (trouves.length >= 200) break;
    }
    return { ligne, trouves };
  });
}
