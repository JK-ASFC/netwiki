// Versions des logiciels : cycles maintenus ou non (données d'endoflife.date), versions citées par un article,
// changements entre deux versions et différences entre deux textes.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { simple, texte } from './tableaux.js';

/** 'finie' | 'bientot' (moins de six mois) | 'maintenue' | 'inconnue' */
export function etatCycle(cycle, aujourdhui) {
  if (cycle?.f === true) return 'finie';
  if (cycle?.f === false) return 'maintenue';
  if (typeof cycle?.f !== 'string') return 'inconnue';
  if (cycle.f < aujourdhui) return 'finie';
  const limite = new Date(aujourdhui + 'T12:00:00Z');
  limite.setUTCMonth(limite.getUTCMonth() + 6);
  return cycle.f < limite.toISOString().slice(0, 10) ? 'bientot' : 'maintenue';
}

export const sourceDe = (id) => `https://endoflife.date/${id}`;

/** Cycle d'une version : « 17.4 » appartient au cycle « 17 », « 7.4.1 » au cycle « 7.4 ». Le plus précis l'emporte. */
export function cycleDe(produit, version) {
  const v = String(version).replace(/^v/i, '');
  return produit.cycles.filter((c) => v === c.c || v.startsWith(c.c + '.') || v.startsWith(c.c + '-')).sort((a, b) => b.c.length - a.c.length)[0] || null;
}

// Images officielles dont le nom diffère de l'identifiant du produit.
const IMAGES = { postgres: 'postgresql', mongo: 'mongodb', node: 'nodejs', httpd: 'apache-http-server', vault: 'hashicorp-vault', loki: 'grafana-loki', golang: 'go', 'server-ce': null };

/** Versions citées par un article dans une image Docker ou dans son en-tête : [{ id, version, cycle }]. */
export function versionsCitees(page, produits, idsDuService = []) {
  const out = new Map();
  const ajouter = (id, version) => {
    const cycle = produits[id] && cycleDe(produits[id], version);
    if (cycle) out.set(`${id}|${cycle.c}`, { id, version, cycle });
  };
  for (const m of page.body.matchAll(/(?:image:\s*["']?|docker (?:run|pull)[^\n]*?\s)((?:[\w.-]+\/)*)([a-z][\w.-]*):(\d[\w.-]*)/g)) {
    // Une image d'un tiers (« bitnami/postgresql », « monprojet/redis ») suit parfois une autre numérotation.
    const depot = m[1].replace(/^docker\.io\//, '').replace(/^library\//, '').replace(/\/$/, '');
    const id = m[2] in IMAGES ? IMAGES[m[2]] : m[2];
    if (id && (!depot || depot.split('/').pop() === m[2] || depot.split('/').pop() === id)) ajouter(id, m[3]);
  }
  const testee = /(\d+(?:\.\d+)+|\b\d+\b)/.exec(String(page.fm?.version_testee || ''))?.[1];
  if (testee && idsDuService.length === 1 && simple(page.fm.version_testee).includes(simple(produits[idsDuService[0]]?.titre || '§').split(' ')[0])) ajouter(idsDuService[0], testee);
  return [...out.values()];
}

/** Cycles situés entre deux versions (la version de départ exclue), du plus ancien au plus récent. */
export function cyclesEntre(produit, de, a) {
  const l = [...produit.cycles].reverse();
  const i = l.findIndex((c) => c.c === de);
  const j = l.findIndex((c) => c.c === a);
  if (i < 0 || j < 0) return [];
  return l.slice(Math.min(i, j) + 1, Math.max(i, j) + 1);
}

const TITRE = /montee|migr|mise a (jour|niveau)|ce qui change|changements? (important|de version)|nouveaut|\bversions?\b|obsol|retire/;
const HORS_SUJET = /dynamique|dns|plusieurs versions|installation|paquets|gestion de versions|precedentes|(php|python) et/;

/** Sections d'articles sur les changements de version : { path, titre, id, extrait }. */
export function sectionsVersions(pages) {
  const out = [];
  for (const p of pages) {
    const morceaux = p.body.split(/^(#{2,4} .+)$/m);
    for (let i = 1; i < morceaux.length; i += 2) {
      const titre = texte(morceaux[i].replace(/^#+\s*/, ''));
      const t = simple(titre);
      if (!TITRE.test(t) || HORS_SUJET.test(t)) continue;
      out.push({ path: p.path, titre, md: morceaux[i + 1].trim() });
    }
  }
  return out;
}

/**
 * Différences ligne à ligne : [{ t: ' ' | '+' | '-', l }]. Algorithme de Myers, borné : au-delà de `max`
 * modifications, les blocs différents sont donnés en entier.
 */
export function differences(avant, apres, max = 1500) {
  const a = avant.split('\n');
  const b = apres.split('\n');
  let d = 0;
  while (d < a.length && d < b.length && a[d] === b[d]) d++;
  let f = 0;
  while (f < a.length - d && f < b.length - d && a[a.length - 1 - f] === b[b.length - 1 - f]) f++;
  const x = a.slice(d, a.length - f);
  const y = b.slice(d, b.length - f);
  const milieu = () => {
    const N = x.length;
    const M = y.length;
    const traces = [];
    let v = new Map([[1, 0]]);
    for (let D = 0; D <= Math.min(N + M, max); D++) {
      traces.push(new Map(v));
      for (let k = -D; k <= D; k += 2) {
        let i = k === -D || (k !== D && (v.get(k - 1) ?? -1) < (v.get(k + 1) ?? -1)) ? v.get(k + 1) : v.get(k - 1) + 1;
        while (i < N && i - k < M && x[i] === y[i - k]) i++;
        v.set(k, i);
        if (i < N || i - k < M) continue;
        // Chemin retrouvé en remontant les étapes.
        const out = [];
        let p = N;
        let q = M;
        for (let e = D; e >= 0 && (p > 0 || q > 0); e--) {
          const w = traces[e];
          const kk = p - q;
          const pk = kk === -e || (kk !== e && (w.get(kk - 1) ?? -1) < (w.get(kk + 1) ?? -1)) ? kk + 1 : kk - 1;
          const pi = w.get(pk) ?? 0;
          const pj = pi - pk;
          while (p > Math.max(pi, 0) && q > Math.max(pj, 0) && x[p - 1] === y[q - 1]) {
            out.push({ t: ' ', l: x[--p] });
            q--;
          }
          if (e === 0) break;
          if (pk === kk + 1) out.push({ t: '+', l: y[--q] });
          else out.push({ t: '-', l: x[--p] });
        }
        return out.reverse();
      }
    }
    return [...x.map((l) => ({ t: '-', l })), ...y.map((l) => ({ t: '+', l }))];
  };
  const egales = (l) => l.map((z) => ({ t: ' ', l: z }));
  return [...egales(a.slice(0, d)), ...(x.length || y.length ? milieu() : []), ...egales(a.slice(a.length - f))];
}

/** Ne garde que les modifications et `contexte` lignes autour ; `saut` compte les lignes cachées. */
export function resserrer(lignes, contexte = 3) {
  const garde = new Set();
  lignes.forEach((x, i) => {
    if (x.t !== ' ') for (let k = i - contexte; k <= i + contexte; k++) garde.add(k);
  });
  const out = [];
  let caches = 0;
  lignes.forEach((x, i) => {
    if (garde.has(i)) {
      if (caches) out.push({ saut: caches });
      caches = 0;
      out.push(x);
    } else caches++;
  });
  if (caches && out.length) out.push({ saut: caches });
  return out;
}
