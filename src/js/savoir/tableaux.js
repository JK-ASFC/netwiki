// Lecture des tableaux Markdown des articles : la matière du comparateur, des ports et des cartes de révision.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

/** Texte lisible d'une cellule : liens, gras et code retirés. */
export const texte = (t) => String(t)
  .replace(/\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/\*\*|`/g, '')
  .replace(/\\\|/g, '|')
  .replace(/<br\s*\/?>/g, ' ')
  .trim();

/** Minuscules sans accents, pour comparer des noms et chercher. */
export const simple = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');

/** Cellules d'une ligne. « \| » et le « | » d'un lien [[page|texte]] ou d'un code ne séparent pas. */
export function cellules(ligne) {
  const propre = ligne.trim().replace(/^\|/, '').replace(/\|$/, '');
  const out = [];
  let c = '';
  let lien = 0;
  for (let i = 0; i < propre.length; i++) {
    if (propre[i] === '\\' && propre[i + 1] === '|') {
      c += '\\|';
      i++;
    } else if (propre[i] === '|' && !lien) {
      out.push(c.trim());
      c = '';
    } else {
      if (propre.startsWith('[[', i)) lien = 1;
      if (propre.startsWith(']]', i)) lien = 0;
      c += propre[i];
    }
  }
  out.push(c.trim());
  return out;
}

const SEPARATEUR = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** Tableaux d'un article : { section, tetes, lignes }, cellules en Markdown brut. */
export function tableaux(body) {
  const L = body.split('\n');
  const out = [];
  let section = '';
  let code = null;
  for (let i = 0; i < L.length; i++) {
    const f = /^\s*(```+|~~~+)/.exec(L[i]);
    if (f) {
      if (!code) code = f[1];
      else if (f[1].startsWith(code)) code = null;
      continue;
    }
    if (code) continue;
    const h = /^#{1,6}\s+(.+)$/.exec(L[i]);
    if (h) section = texte(h[1]);
    if (!L[i].trim().startsWith('|') || !SEPARATEUR.test(L[i + 1] || '')) continue;
    const t = { section, tetes: cellules(L[i]), lignes: [] };
    for (i += 2; i < L.length && L[i].trim().startsWith('|'); i++) t.lignes.push(cellules(L[i]));
    i--;
    out.push(t);
  }
  return out;
}
