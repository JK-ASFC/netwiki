// Calculs d'adressage IPv4 et IPv6 : sous-réseaux, découpage, plan par site et par VLAN.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const BITS = { 4: 32, 6: 128 };

/** Adresse IPv4 ou IPv6 → { v, n } (n : BigInt), ou null si invalide. */
export function lireIP(texte) {
  const s = String(texte || '').trim();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) {
    const o = s.split('.').map(Number);
    return o.some((x) => x > 255) ? null : { v: 4, n: o.reduce((n, x) => n * 256n + BigInt(x), 0n) };
  }
  if (!s.includes(':') || !/^[0-9a-f:.]+$/i.test(s)) return null;
  let t = s;
  const fin4 = /:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(t); // ::ffff:192.0.2.1
  if (fin4) {
    const q = lireIP(fin4[1]);
    if (!q) return null;
    t = t.slice(0, -fin4[1].length) + (q.n >> 16n).toString(16) + ':' + (q.n & 0xffffn).toString(16);
  }
  const parties = t.split('::');
  if (parties.length > 2) return null;
  const mots = (x) => (x ? x.split(':') : []);
  const a = mots(parties[0]);
  const b = mots(parties[1]);
  const vide = 8 - a.length - b.length;
  if (parties.length === 1 ? vide !== 0 : vide < 1) return null;
  const tous = [...a, ...Array(vide).fill('0'), ...b];
  if (tous.some((m) => !/^[0-9a-f]{1,4}$/i.test(m))) return null;
  return { v: 6, n: tous.reduce((n, m) => (n << 16n) | BigInt('0x' + m), 0n) };
}

/** Adresse en texte ; IPv6 abrégée selon la RFC 5952. */
export function ecrireIP(v, n) {
  if (v === 4) return [24n, 16n, 8n, 0n].map((d) => (n >> d) & 255n).join('.');
  if (n >> 32n === 0xffffn) return '::ffff:' + ecrireIP(4, n & 0xffffffffn);
  const mots = [...Array(8)].map((_, i) => ((n >> BigInt(112 - 16 * i)) & 0xffffn).toString(16));
  let debut = -1;
  let taille = 1; // un seul groupe nul ne s'abrège pas
  for (let i = 0; i < 8; i++) {
    let j = i;
    while (j < 8 && mots[j] === '0') j++;
    if (j - i > taille) [debut, taille] = [i, j - i];
    i = Math.max(i, j - 1);
  }
  return debut < 0 ? mots.join(':') : mots.slice(0, debut).join(':') + '::' + mots.slice(debut + taille).join(':');
}

export const ipv6Complete = (n) => n.toString(16).padStart(32, '0').match(/.{4}/g).join(':');

const masqueDe = (v, p) => ((1n << BigInt(p)) - 1n) << BigInt(BITS[v] - p);

/** Masque « 255.255.255.0 » → 24, ou null s'il n'est pas continu. */
function longueurMasque(n) {
  for (let p = 0; p <= 32; p++) if (masqueDe(4, p) === n) return p;
  return null;
}

/** « 10.0.1.5/24 », « 10.0.1.5 255.255.255.0 » ou « 2001:db8::1/64 » → { v, n, prefixe }, ou null. */
export function lireCidr(texte) {
  const m = /^\s*([0-9a-f:.]+)\s*(?:\/\s*|\s+)([0-9.]+)\s*$/i.exec(String(texte || ''));
  const ip = m && lireIP(m[1]);
  if (!ip) return null;
  let p;
  if (m[2].includes('.')) {
    const masque = ip.v === 4 && lireIP(m[2]);
    p = masque ? longueurMasque(masque.n) : null;
  } else p = Number(m[2]);
  return p === null || !Number.isInteger(p) || p > BITS[ip.v] ? null : { ...ip, prefixe: p };
}

// Plages à usage particulier (registres IANA « Special-Purpose Address » IPv4 et IPv6), de la plus précise à la plus large.
const PLAGES = [
  ['10.0.0.0/8', 'Privée (RFC 1918)'], ['172.16.0.0/12', 'Privée (RFC 1918)'], ['192.168.0.0/16', 'Privée (RFC 1918)'],
  ['100.64.0.0/10', 'Partagée entre opérateurs, CGNAT (RFC 6598)'], ['127.0.0.0/8', 'Boucle locale (RFC 1122)'],
  ['169.254.0.0/16', 'Lien local, APIPA (RFC 3927)'], ['192.0.2.0/24', 'Documentation (RFC 5737)'],
  ['198.51.100.0/24', 'Documentation (RFC 5737)'], ['203.0.113.0/24', 'Documentation (RFC 5737)'],
  ['198.18.0.0/15', 'Tests de performance (RFC 2544)'], ['224.0.0.0/4', 'Multidiffusion (RFC 5771)'], ['240.0.0.0/4', 'Réservée (RFC 1112)'],
  ['::1/128', 'Boucle locale (RFC 4291)'], ['::/128', 'Adresse non spécifiée (RFC 4291)'], ['::ffff:0:0/96', 'IPv4 représentée en IPv6 (RFC 4291)'],
  ['fe80::/10', 'Lien local (RFC 4291)'], ['fc00::/7', 'Locale unique, ULA (RFC 4193)'], ['2001:db8::/32', 'Documentation (RFC 3849)'],
  ['3fff::/20', 'Documentation (RFC 9637)'], ['ff00::/8', 'Multidiffusion (RFC 4291)'], ['2000::/3', 'Unicast globale (RFC 4291)'],
].map(([c, nom]) => ({ ...lireCidr(c), nom }));

export function typeAdresse({ v, n }) {
  const p = PLAGES.find((x) => x.v === v && (n & masqueDe(v, x.prefixe)) === x.n);
  return p ? p.nom : v === 4 ? 'Publique' : 'Non attribuée';
}

/** Tout ce qu'il faut savoir sur un sous-réseau. */
export function sousReseau({ v, n, prefixe }) {
  const masque = masqueDe(v, prefixe);
  const reseau = n & masque;
  const total = 1n << BigInt(BITS[v] - prefixe);
  const derniere = reseau + total - 1n;
  // IPv4 : réseau et diffusion ne s'attribuent pas, sauf en /31 (RFC 3021) et /32. IPv6 n'a pas de diffusion.
  const reserve = v === 4 && prefixe < 31;
  return {
    v, prefixe, masque, reseau, total, derniere,
    premierHote: reserve ? reseau + 1n : reseau,
    dernierHote: reserve ? derniere - 1n : derniere,
    hotes: reserve ? total - 2n : total,
    diffusion: reserve ? derniere : null,
    generique: v === 4 ? total - 1n : null,
  };
}

/** Découpe un réseau en sous-réseaux de longueur `vers` : { total, liste } (liste limitée à `max`). */
export function decouper(r, vers, max = 256) {
  if (!Number.isInteger(vers) || vers < r.prefixe || vers > BITS[r.v]) return null;
  const { reseau } = sousReseau(r);
  const total = 1n << BigInt(vers - r.prefixe);
  const pas = 1n << BigInt(BITS[r.v] - vers);
  const liste = [];
  for (let i = 0n; i < total && i < BigInt(max); i++) liste.push(sousReseau({ v: r.v, n: reseau + i * pas, prefixe: vers }));
  return { total, liste };
}

/** Écriture binaire alignée sur les octets, avec la limite réseau / hôte (IPv4). */
export function binaire4(n, prefixe) {
  const b = n.toString(2).padStart(32, '0');
  let out = '';
  for (let i = 0; i < 32; i++) out += (i && i % 8 === 0 ? '.' : '') + (i === prefixe ? '|' : '') + b[i];
  return out;
}

/** Plus petit préfixe IPv4 qui accepte `hotes` machines, passerelle comprise. */
export function prefixePour(hotes) {
  for (let p = 30; p >= 0; p--) if (2 ** (32 - p) - 2 >= hotes) return p;
  return null;
}

/**
 * Plan d'adressage IPv4 : un bloc par site, de même taille, et dans chaque bloc un sous-réseau par VLAN.
 * vlans : [{ id, nom, hotes }] (machines, hors passerelle). `marge` : croissance prévue en %.
 * Les VLAN les plus grands sont placés d'abord : chacun reste aligné et aucun trou n'apparaît entre eux.
 */
export function planAdressage({ base, sites, vlans, marge = 0 }) {
  if (!base || base.v !== 4) throw new Error('Indiquez un réseau IPv4 de départ, par exemple 10.0.0.0/16.');
  if (!sites.length || !vlans.length) throw new Error('Indiquez au moins un site et un VLAN.');
  const besoins = vlans.map((v) => {
    const prefixe = prefixePour(Math.ceil(v.hotes * (1 + marge / 100)) + 1);
    if (prefixe === null) throw new Error(`Trop de machines dans le VLAN ${v.id}.`);
    return { ...v, prefixe };
  }).sort((a, b) => a.prefixe - b.prefixe || a.id - b.id);
  const somme = besoins.reduce((s, b) => s + 2 ** (32 - b.prefixe), 0);
  const prefixeSite = 32 - Math.ceil(Math.log2(somme));
  const debut = sousReseau(base).reseau;
  const tailleSite = 2n ** BigInt(32 - prefixeSite);
  if (tailleSite * BigInt(sites.length) > sousReseau(base).total) {
    const manque = 32 - Math.ceil(Math.log2(Number(tailleSite) * sites.length));
    throw new Error(manque < 0 ? 'Ce plan dépasse la taille de tout l’espace IPv4.' : `Réseau de départ trop petit : il faut au moins un /${manque}.`);
  }
  return {
    prefixeSite,
    sites: sites.map((nom, i) => {
      let n = debut + BigInt(i) * tailleSite;
      const bloc = sousReseau({ v: 4, n, prefixe: prefixeSite });
      const lignes = besoins.map((b) => {
        const r = sousReseau({ v: 4, n, prefixe: b.prefixe });
        n += r.total;
        return { ...b, r };
      });
      return { nom, bloc, lignes: lignes.sort((a, b) => a.id - b.id) };
    }),
  };
}

/** « 10 Postes 120 » (une ligne par VLAN) → [{ id, nom, hotes }]. */
export function lireVlans(texte) {
  const vus = new Set();
  return String(texte || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^(\d{1,4})[\s;,]+(.+?)[\s;,]+(\d{1,8})$/.exec(l);
    const id = m && Number(m[1]);
    if (!m || id < 1 || id > 4094 || Number(m[3]) < 1) throw new Error(`Ligne non comprise : « ${l} ». Écrivez le numéro (1 à 4094), le nom puis le nombre de machines.`);
    if (vus.has(id)) throw new Error(`Le VLAN ${id} apparaît deux fois.`);
    vus.add(id);
    return { id, nom: m[2], hotes: Number(m[3]) };
  });
}
