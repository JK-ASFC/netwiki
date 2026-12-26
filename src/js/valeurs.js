// Valeurs d'une page (adresses, noms, interfaces, « <à remplacer> ») relevées dans ses blocs de code,
// et remplacement par celles du lecteur, à l'affichage seulement.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const ADRESSE = /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?:\/\d{1,2})?(?![\d.]*\d)/g;
const INTERFACE = /(?<![\w./-])(?:eth\d+|ens\d+|enp\d+s\d+\w*|eno\d+|vmbr\d+|bond\d+|wlan\d+|br\d+)(?![\w-])/g;
const NOM = /(?<![\w.-])(?:[a-z0-9]+(?:-[a-z0-9]+)*\.)+(?:exemple\.fr|exemple\.lan|exemple\.com)(?![\w-])/gi;
const MACHINE = /(?<![\w./-])(?:srv|pc|sw|fw|nas|mx|dc|web|db)-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w.-])/gi;
const A_REMPLACER = /<[A-Za-zÀ-ÿ][\wÀ-ÿ '-]{1,30}>/g;
const BALISES = new Set(['xml', 'html', 'mermaid', 'php', 'svg']);
const NEUTRES = /^(0\.0\.0\.0|127\.|255\.|224\.|1\.1\.1\.1|1\.0\.0\.1|8\.8\.|9\.9\.9\.9|10\.0\.0\.0\/8|172\.16\.0\.0\/12|192\.168\.0\.0\/16|169\.254\.)/;

/** Valeurs trouvées, des plus fréquentes aux plus rares : [{ valeur, genre, nombre }]. */
export function detecterValeurs(corps, max = 12) {
  const vus = new Map();
  const noter = (valeur, genre) => {
    const x = vus.get(valeur) || { valeur, genre, nombre: 0 };
    x.nombre++;
    vus.set(valeur, x);
  };
  for (const m of String(corps).matchAll(/^\s*```+[ \t]*(\S*)[^\n]*\n([\s\S]*?)^\s*```+\s*$/gm)) {
    const lang = m[1].toLowerCase();
    if (BALISES.has(lang)) continue;
    for (const [v] of m[2].matchAll(ADRESSE)) if (!NEUTRES.test(v) && v.split('/')[0].split('.').every((o) => +o < 256)) noter(v, v.includes('/') ? 'Réseau' : 'Adresse');
    for (const [v] of m[2].matchAll(INTERFACE)) noter(v, 'Interface');
    for (const [v] of m[2].matchAll(NOM)) noter(v, 'Nom');
    for (const [v] of m[2].matchAll(MACHINE)) noter(v, 'Machine');
    for (const [v] of m[2].matchAll(A_REMPLACER)) noter(v, 'À remplir');
  }
  const poids = (x) => x.nombre + (x.genre === 'À remplir' ? 100 : 0);
  return [...vus.values()].sort((a, b) => poids(b) - poids(a)).slice(0, max);
}

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Fonction de remplacement en une seule passe (une valeur saisie n'est jamais remplacée à son tour), ou null. */
export function remplacerValeurs(choix) {
  const e = Object.entries(choix || {}).filter(([k, v]) => k && String(v).trim() && v !== k).map(([k, v]) => [k, String(v).replace(/[\r\n]+/g, ' ').trim()]);
  if (!e.length) return null;
  const table = new Map(e);
  const re = new RegExp(e.map(([k]) => k).sort((x, y) => y.length - x.length).map((k) => (k[0] === '<' ? echapper(k) : `(?<![\\w.-])${echapper(k)}(?![\\w-]|\\.\\w|/\\d)`)).join('|'), 'g');
  return (t) => String(t).replace(re, (m) => table.get(m) ?? m);
}
