// Recherche plein texte locale (MiniSearch) : tolérante aux fautes, préfixes, insensible aux accents.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import MiniSearch from 'minisearch';
import { esc, normalize } from './ui.js';
import { api } from './state.js';
import { ancestors, crumbText, store } from './store.js';

const STOP = new Set(
  'le la les un une des de du d l et ou en au aux a à ce ces cet cette son sa ses pour par sur dans avec sans est sont the of and to in is on for'.split(' ')
);

// Options de l'index, partagées entre la construction et le rechargement d'un index précalculé :
// la désérialisation (MiniSearch.loadJS) doit utiliser exactement la même configuration.
const INDEX_OPTIONS = {
  idField: 'path',
  fields: ['title', 'tags', 'headings', 'description', 'crumbs', 'text'],
  storeFields: ['title'],
  processTerm: (term) => {
    const t = normalize(term);
    return t.length < 2 || STOP.has(t) ? null : t;
  },
  // « named.conf » ou « 192.168.1.10 » sont indexés entiers et par morceaux.
  tokenize: (s) =>
    s
      .split(/[\s\-—–,;:!?()[\]{}"'«»/\\=<>|+*`]+/u)
      .map((t) => t.replace(/^\.+|\.+$/g, ''))
      .flatMap((t) => (t.includes('.') ? [t, ...t.split('.')] : [t])),
  searchOptions: {
    boost: { title: 6, tags: 4, headings: 2.5, description: 2, crumbs: 1.5, text: 1 },
    prefix: (term) => term.length >= 2,
    fuzzy: (term) => (term.length > 5 ? 0.2 : false),
    combineWith: 'AND',
  },
};

let index = null;
let loading = null; // promesse de chargement en cours (évite les constructions concurrentes)

/**
 * Empreinte rapide du contenu vivant (FNV-1a sur chemin + corps, pages triées).
 * Elle doit être identique côté build et côté application : un index précalculé n'est réutilisé
 * que si l'empreinte du contenu installé correspond à celle enregistrée au build.
 */
export function contentSignature() {
  const paths = [...store.pages.keys()].sort();
  let h = 0x811c9dc5 >>> 0;
  const mix = (s) => {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h = (h ^ (c & 0xff)) >>> 0;
      h = (h ^ ((c >> 8) & 0xff)) >>> 0;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h = Math.imul(h ^ 0, 0x01000193) >>> 0;
  };
  for (const p of paths) {
    mix(p);
    mix('\u0000');
    mix(store.pages.get(p).body);
    mix('\u0000');
  }
  return (h >>> 0).toString(16);
}

function docsFromStore() {
  const docs = [];
  for (const p of store.pages.values()) {
    docs.push({
      path: p.path,
      title: p.title,
      tags: p.tags.join(' '),
      headings: [...p.body.matchAll(/^#{1,4}\s+(.+)$/gm)].map((m) => m[1]).join(' \n '),
      description: p.description,
      crumbs: crumbText(p),
      text: plain(p.body),
    });
  }
  return docs;
}

function plain(md) {
  return md
    .replace(/```([^\n]*)\n/g, ' $1\n') // garde le langage et le titre (chemin de fichier) des blocs de code
    .replace(/```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
    .replace(/^>\s*\[![a-z]+\]/gim, '')
    .replace(/<\/?[a-z][^>]*>/gi, ' ') // balises HTML (diagrammes, <br/>, <kbd>)
    .replace(/[#>*_`|~]/g, ' ')
    .replace(/[ \t]+/g, ' ');
}

/** Améliore la supervision du contenu en détectant les incohérences courantes. */
export function auditContent(page) {
  const issues = [];
  if (!page.title) issues.push('Titre manquant');
  if (page.body && page.body.length < 50) issues.push('Contenu très court');
  if (page.tags && page.tags.length === 0 && !page.description) issues.push('Pas de tags ni de description');
  return { path: page.path, issues };
}

/** Construit l'index complet à partir du contenu en mémoire (~2 s pour 5000+ pages). */
export function buildIndex() {
  index = new MiniSearch(INDEX_OPTIONS);
  index.addAll(docsFromStore());
  return index;
}

/** Sérialise l'index (pour le précalcul au build) : empreinte + nombre de pages + index MiniSearch. */
export function buildSearchIndex() {
  buildIndex();
  return { sig: contentSignature(), count: store.pages.size, idx: index.toJSON() };
}

/**
 * Prépare l'index sans bloquer : réutilise l'index précalculé livré avec l'application si l'empreinte
 * du contenu installé correspond, sinon le reconstruit entièrement. Idempotent et non concurrent.
 */
export function ensureIndex() {
  if (index) return Promise.resolve(index);
  if (loading) return loading;
  loading = (async () => {
    try {
      const meta = await api.searchIndexMeta?.();
      if (meta && meta.count === store.pages.size && meta.sig === contentSignature()) {
        // Données transférées en chaîne puis désérialisées ici (MiniSearch.loadJSON) : plus rapide
        // qu'un clone IPC d'objet, et bien plus rapide qu'une reconstruction complète.
        const data = await api.searchIndexData();
        if (data) return (index = MiniSearch.loadJSON(data, INDEX_OPTIONS));
      }
    } catch {
      // index précalculé indisponible (build de dev, plate-forme web, contenu modifié…) : reconstruction
    }
    return buildIndex();
  })();
  loading.finally(() => {
    loading = null;
  });
  return loading;
}

/** Invalide l'index (après rechargement du contenu) : il sera reconstruit à la demande. */
export function invalidateIndex() {
  index = null;
  loading = null;
}

/**
 * Recherche. Syntaxe : mots libres, `#tag` pour filtrer par étiquette.
 * `scope` : chemin d'un dossier pour restreindre la recherche.
 * `strict` : uniquement les articles contenant tous les mots (début de mot, sans approximation
 * ni repli sur « au moins un mot ») — c'est le mode de la recherche instantanée.
 */
export function search(query, { scope = '', limit = 60, strict = false } = {}) {
  if (!index) buildIndex();
  const tags = [...query.matchAll(/#([\p{L}\p{N}_.-]+)/gu)].map((m) => normalize(m[1]));
  const q = query.replace(/#[\p{L}\p{N}_.-]+/gu, ' ').trim();
  const inScope = (p) => !scope || p.path.startsWith(scope + '/');
  const hasTags = (p) => tags.every((t) => p.tags.some((pt) => normalize(pt) === t));

  let results;
  if (q && strict) {
    results = index.search(q, { prefix: true, fuzzy: false, combineWith: 'AND' });
    results = results.map((r) => ({ page: store.pages.get(r.id), score: r.score, terms: r.terms }));
  } else if (q) {
    results = index.search(q);
    if (!results.length) results = index.search(q, { combineWith: 'OR' });
    results = results.map((r) => ({ page: store.pages.get(r.id), score: r.score, terms: r.terms }));
  } else if (tags.length) {
    results = [...store.pages.values()].map((page) => ({ page, score: 1, terms: [] }));
  } else return [];

  return results.filter((r) => r.page && inScope(r.page) && hasTags(r.page)).slice(0, limit);
}

/** Extrait le passage qui contient le plus de termes recherchés différents, avec surlignage. */
export function snippet(path, terms, len = 170) {
  // Texte brut calculé à la demande (seulement pour les résultats affichés), plutôt que conservé
  // en mémoire pour les 5000+ pages : économise une copie complète du contenu.
  const page = store.pages.get(path);
  const text = page ? plain(page.body).replace(/\s+/g, ' ').trim() : '';
  if (!text) return '';
  const norm = normalize(text);
  const keys = [...new Set(terms.map(normalize).filter(Boolean))];
  const hits = [];
  keys.forEach((k, ki) => {
    for (let i = norm.indexOf(k); i >= 0 && hits.length < 2000; i = norm.indexOf(k, i + k.length)) hits.push([i, ki]);
  });
  hits.sort((a, b) => a[0] - b[0]);
  let pos = hits.length ? hits[0][0] : 0;
  let best = 0;
  for (let a = 0; a < hits.length; a++) {
    const seen = new Set();
    for (let b = a; b < hits.length && hits[b][0] < hits[a][0] + len - 60; b++) seen.add(hits[b][1]);
    if (seen.size > best) {
      best = seen.size;
      pos = hits[a][0];
    }
  }
  const start = Math.max(0, pos - 50);
  let chunk = text.slice(start, start + len);
  let out = esc(chunk);
  if (keys.length && norm.length === text.length) {
    const normChunk = norm.slice(start, start + len);
    const ranges = [];
    const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    let m;
    while ((m = re.exec(normChunk))) ranges.push([m.index, m.index + m[0].length]);
    if (ranges.length) {
      out = '';
      let last = 0;
      for (const [a, b] of ranges) {
        out += esc(chunk.slice(last, a)) + '<mark>' + esc(chunk.slice(a, b)) + '</mark>';
        last = b;
      }
      out += esc(chunk.slice(last));
    }
  }
  return (start > 0 ? '… ' : '') + out + (start + len < text.length ? ' …' : '');
}

export function highlightTitle(title, terms) {
  const keys = terms.map(normalize).filter((k) => k.length > 1);
  const norm = normalize(title);
  if (!keys.length || norm.length !== title.length) return esc(title);
  const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(norm))) {
    out += esc(title.slice(last, m.index)) + '<mark>' + esc(title.slice(m.index, m.index + m[0].length)) + '</mark>';
    last = m.index + m[0].length;
  }
  return out + esc(title.slice(last));
}

export function topLevelScopes() {
  return store.root ? store.root.children.filter((c) => c.type === 'folder') : [];
}

export { ancestors };
