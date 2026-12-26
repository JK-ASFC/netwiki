// Lecture locale de certificats X.509 (RFC 5280) au format PEM : dates, noms, clé et chaîne. Rien n'est envoyé.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { ecrireIP } from './ip.js';

/** Lit un élément DER : { tag, debut, fin, contenu (début du contenu) }. */
function element(o, i, limite = o.length) {
  const tag = o[i];
  let n = o[i + 1];
  let c = i + 2;
  if (n & 0x80) {
    const k = n & 0x7f;
    if (k < 1 || k > 4) throw new Error('Certificat illisible.');
    n = 0;
    for (let j = 0; j < k; j++) n = n * 256 + o[c++];
  }
  if (tag === undefined || !(c + n <= limite)) throw new Error('Certificat incomplet ou abîmé.');
  return { tag, debut: i, contenu: c, fin: c + n };
}
function enfants(o, e) {
  const out = [];
  for (let i = e.contenu; i < e.fin; ) {
    const x = element(o, i, e.fin);
    out.push(x);
    i = x.fin;
  }
  return out;
}
const octets = (o, e) => o.subarray(e.contenu, e.fin);
const hexa = (b, sep = ':') => [...b].map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(sep);

function oid(b) {
  const out = [];
  let n = 0;
  for (const x of b) {
    n = n * 128 + (x & 0x7f);
    if (!(x & 0x80)) {
      if (out.length) out.push(n);
      else out.push(Math.min(2, Math.floor(n / 40)), n - 40 * Math.min(2, Math.floor(n / 40)));
      n = 0;
    }
  }
  return out.join('.');
}

const ATTRIBUTS = { '2.5.4.3': 'CN', '2.5.4.4': 'SN', '2.5.4.5': 'serialNumber', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.42': 'GN', '0.9.2342.19200300.100.1.25': 'DC', '0.9.2342.19200300.100.1.1': 'UID', '1.2.840.113549.1.9.1': 'emailAddress' };
const SIGNATURES = { '1.2.840.113549.1.1.5': 'RSA avec SHA-1', '1.2.840.113549.1.1.10': 'RSA-PSS', '1.2.840.113549.1.1.11': 'RSA avec SHA-256', '1.2.840.113549.1.1.12': 'RSA avec SHA-384', '1.2.840.113549.1.1.13': 'RSA avec SHA-512', '1.2.840.10045.4.1': 'ECDSA avec SHA-1', '1.2.840.10045.4.3.2': 'ECDSA avec SHA-256', '1.2.840.10045.4.3.3': 'ECDSA avec SHA-384', '1.2.840.10045.4.3.4': 'ECDSA avec SHA-512', '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448', '1.2.840.113549.1.1.4': 'RSA avec MD5' };
const COURBES = { '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521' };
const USAGES = ['signature numérique', 'non-répudiation', 'chiffrement de clé', 'chiffrement de données', 'accord de clé', 'signature de certificats', 'signature de CRL', 'chiffrement seul', 'déchiffrement seul'];
const USAGES_ETENDUS = { '1.3.6.1.5.5.7.3.1': 'serveur TLS', '1.3.6.1.5.5.7.3.2': 'client TLS', '1.3.6.1.5.5.7.3.3': 'signature de code', '1.3.6.1.5.5.7.3.4': 'e-mail', '1.3.6.1.5.5.7.3.8': 'horodatage', '1.3.6.1.5.5.7.3.9': 'réponses OCSP' };

function texte(o, e) {
  const b = octets(o, e);
  if (e.tag === 0x1e) return new TextDecoder('utf-16be').decode(b);
  return new TextDecoder(e.tag === 0x0c ? 'utf-8' : 'latin1').decode(b);
}
const nom = (o, e) => enfants(o, e).flatMap((r) => enfants(o, r)).map((a) => {
  const [t, v] = enfants(o, a);
  const id = oid(octets(o, t));
  return { type: ATTRIBUTS[id] || id, valeur: texte(o, v) };
});
export const ecrireNom = (n) => n.map((a) => `${a.type}=${a.valeur}`).join(', ') || '(vide)';

function date(o, e) {
  const s = new TextDecoder('latin1').decode(octets(o, e));
  const m = (e.tag === 0x17 ? /^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/ : /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/).exec(s);
  if (!m) throw new Error('Date de certificat non comprise.');
  const an = e.tag === 0x17 ? (+m[1] < 50 ? 2000 : 1900) + +m[1] : +m[1];
  return Date.UTC(an, m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

function ipv(b) {
  const n = [...b].reduce((x, y) => (x << 8n) | BigInt(y), 0n);
  return b.length === 4 ? ecrireIP(4, n) : b.length === 16 ? ecrireIP(6, n) : hexa(b);
}

export function lireDer(o) {
  const racine = element(o, 0);
  const [tbs, alg] = enfants(o, racine);
  const c = enfants(o, tbs);
  if (c[0].tag === 0xa0) c.shift(); // version
  const [serie, , emetteur, validite, sujet, cle] = c;
  const [debut, fin] = enfants(o, validite).map((d) => date(o, d));
  const [algCle, bits] = enfants(o, cle);
  const [idCle, param] = enfants(o, algCle).map((x) => (x.tag === 6 ? oid(octets(o, x)) : null));
  let typeCle = idCle;
  if (idCle === '1.2.840.113549.1.1.1') {
    const mod = enfants(o, element(o, bits.contenu + 1))[0];
    const b = octets(o, mod);
    const utile = b[0] === 0 ? b.subarray(1) : b;
    typeCle = `RSA ${(utile.length - 1) * 8 + (32 - Math.clz32(utile[0]))} bits`;
  } else if (idCle === '1.2.840.10045.2.1') typeCle = `ECDSA ${COURBES[param] || param}`;
  else if (SIGNATURES[idCle]) typeCle = SIGNATURES[idCle];
  const r = {
    der: o, sujet: nom(o, sujet), emetteur: nom(o, emetteur), debut, fin, typeCle,
    sujetBrut: hexa(octets(o, sujet)), emetteurBrut: hexa(octets(o, emetteur)),
    serie: hexa(octets(o, serie)), signature: SIGNATURES[oid(octets(o, enfants(o, alg)[0]))] || oid(octets(o, enfants(o, alg)[0])),
    noms: [], ac: false, usages: [], etendus: [],
  };
  const ext = c.find((x) => x.tag === 0xa3);
  for (const e of ext ? enfants(o, enfants(o, ext)[0]) : []) {
    const p = enfants(o, e);
    const id = oid(octets(o, p[0]));
    const v = element(o, p.at(-1).contenu);
    if (id === '2.5.29.17')
      r.noms = enfants(o, v).map((x) => {
        const b = octets(o, x);
        const t = x.tag & 0x1f;
        return t === 2 || t === 1 || t === 6 ? new TextDecoder('latin1').decode(b) : t === 7 ? ipv(b) : t === 4 ? ecrireNom(nom(o, element(o, x.contenu))) : '(autre type de nom)';
      });
    else if (id === '2.5.29.19') r.ac = enfants(o, v).some((x) => x.tag === 1 && o[x.contenu] !== 0);
    else if (id === '2.5.29.15') r.usages = USAGES.filter((_, i) => (o[v.contenu + 1 + (i >> 3)] ?? 0) & (0x80 >> (i & 7)) && v.contenu + 1 + (i >> 3) < v.fin);
    else if (id === '2.5.29.37') r.etendus = enfants(o, v).map((x) => oid(octets(o, x))).map((x) => USAGES_ETENDUS[x] || x);
  }
  return r;
}

/** Tous les certificats d'un texte PEM. */
export function lirePem(t) {
  const blocs = [...String(t || '').matchAll(/-----BEGIN (?:TRUSTED |X509 )?CERTIFICATE-----([\s\S]*?)-----END/g)];
  if (!blocs.length) throw new Error('Aucun certificat trouvé : le texte doit contenir « -----BEGIN CERTIFICATE----- ».');
  return blocs.map(([, b]) => {
    let bin;
    try {
      bin = atob(b.replace(/\s+/g, ''));
    } catch {
      throw new Error('Certificat mal copié : le contenu en base 64 est abîmé.');
    }
    return lireDer(Uint8Array.from(bin, (x) => x.charCodeAt(0)));
  });
}

/** Remet la chaîne dans l'ordre (serveur → racine) et relève les problèmes, d'après les noms des certificats. */
export function verifierChaine(certs, maintenant = Date.now()) {
  const suite = [];
  const reste = [...certs];
  let c = reste.find((x) => !reste.some((y) => y !== x && y.emetteurBrut === x.sujetBrut)) || reste[0];
  while (c) {
    suite.push(c);
    reste.splice(reste.indexOf(c), 1);
    const courant = c;
    c = courant.emetteurBrut === courant.sujetBrut ? null : reste.find((x) => x.sujetBrut === courant.emetteurBrut);
  }
  const problemes = [];
  for (const x of certs) {
    const cn = ecrireNom(x.sujet);
    if (x.fin < maintenant) problemes.push(`Expiré : ${cn}`);
    else if (x.debut > maintenant) problemes.push(`Pas encore valable : ${cn}`);
    else if (x.fin - maintenant < 30 * 864e5) problemes.push(`Expire dans moins de 30 jours : ${cn}`);
    if (/SHA-1$|MD5/.test(x.signature) && x.sujetBrut !== x.emetteurBrut) problemes.push(`Signature obsolète (${x.signature}) : ${cn}`);
  }
  for (const x of suite.slice(1)) if (!x.ac) problemes.push(`Ce certificat émet un autre certificat sans être une autorité : ${ecrireNom(x.sujet)}`);
  if (!suite[0].ac && !suite[0].noms.length) problemes.push('Aucun nom alternatif (SAN) : les navigateurs refusent ce certificat pour un site.');
  if (reste.length) problemes.push(`${reste.length} certificat(s) sans lien avec la chaîne.`);
  if (suite.some((x, i) => certs[i] !== x)) problemes.push('Les certificats ne sont pas dans l’ordre attendu : serveur d’abord, puis intermédiaires.');
  const dernier = suite.at(-1);
  return { suite, reste, problemes, complete: dernier.sujetBrut === dernier.emetteurBrut, manquant: ecrireNom(dernier.emetteur) };
}
